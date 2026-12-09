"use client";
/**
 * .sbpub.zip 처리 — 전부 브라우저에서 한다 (Vercel 함수 요청 본문 ~4.5MB 제한 회피).
 * zip 해제 → snapshot.json 검증 → 이미지마다 해시·WebP 3단계 생성 → Storage 직접 업로드.
 */
import JSZip from "jszip";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BUCKET, IMAGE_WIDTHS } from "./env";
import { storagePath } from "./images";
import { imageRefs, mapImages, parseSnapshot, type Snapshot } from "./snapshot";

export type Progress = { done: number; total: number; skipped: number };

export type LoadedBundle = { snapshot: Snapshot; files: Map<string, JSZip.JSZipObject>; refs: string[] };

const norm = (p: string) => p.replace(/\\/g, "/").replace(/^\.?\//, "");

export async function loadBundle(file: File): Promise<LoadedBundle> {
  if (file.size > 300 * 1024 * 1024) throw new Error("번들이 300MB를 넘습니다.");
  const zip = await JSZip.loadAsync(file);
  const files = new Map<string, JSZip.JSZipObject>();
  zip.forEach((p, f) => { if (!f.dir) files.set(norm(p), f); });
  // 최상위 폴더 하나로 감싼 zip도 허용
  const snapKey = [...files.keys()].find((k) => k === "snapshot.json" || /^[^/]+\/snapshot\.json$/.test(k));
  if (!snapKey) throw new Error("snapshot.json이 없습니다. Storyboard Maker의 '웹 공개용 내보내기' 파일인지 확인하세요.");
  const prefix = snapKey.slice(0, -"snapshot.json".length);
  let raw: unknown;
  try { raw = JSON.parse(await files.get(snapKey)!.async("string")); }
  catch { throw new Error("snapshot.json을 읽을 수 없습니다(JSON 오류)."); }
  const r = parseSnapshot(raw);
  if (!r.ok) throw new Error(r.errors.join("\n"));

  const scoped = new Map<string, JSZip.JSZipObject>();
  for (const [k, f] of files) if (k.startsWith(prefix)) scoped.set(k.slice(prefix.length), f);
  const refs = imageRefs(r.snapshot);
  const missing = refs.filter((x) => !scoped.has(norm(x)));
  if (missing.length) throw new Error(`번들에 없는 이미지: ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? " 외" : ""}`);
  for (const x of refs) if (!/\.(png|jpe?g|webp)$/i.test(x)) throw new Error(`지원하지 않는 이미지 형식: ${x}`);
  return { snapshot: r.snapshot, files: scoped, refs };
}

async function sha256Hex(buf: ArrayBuffer) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

async function toWebp(bmp: ImageBitmap, width: number): Promise<Blob> {
  const w = Math.min(width, bmp.width);
  const h = Math.round((bmp.height * w) / bmp.width);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("WebP 변환 실패"))), "image/webp", 0.82));
}

/** 이미지를 올리고, 이미지 참조를 해시로 바꾼 스냅샷을 돌려준다. 같은 해시가 이미 있으면 건너뛴다. */
export async function uploadBundle(
  supabase: SupabaseClient, b: LoadedBundle, onProgress: (p: Progress) => void,
): Promise<Snapshot> {
  const hashes = new Map<string, string>();
  const p: Progress = { done: 0, total: b.refs.length, skipped: 0 };
  onProgress({ ...p });
  const queue = [...b.refs];
  const worker = async () => {
    for (let ref = queue.shift(); ref; ref = queue.shift()) {
      const buf = await b.files.get(norm(ref))!.async("arraybuffer");
      const hash = await sha256Hex(buf);
      hashes.set(ref, hash);
      const { data: existing } = await supabase.storage.from(BUCKET).list("img", { search: hash, limit: 5 });
      if ((existing?.length ?? 0) >= IMAGE_WIDTHS.length) {
        p.skipped++;
      } else {
        const bmp = await createImageBitmap(new Blob([buf]));
        try {
          for (const w of IMAGE_WIDTHS) {
            const blob = await toWebp(bmp, w);
            const { error } = await supabase.storage.from(BUCKET).upload(storagePath(hash, w), blob, {
              contentType: "image/webp", cacheControl: "31536000", upsert: true,
            });
            if (error) throw new Error(`이미지 업로드 실패(${ref}): ${error.message}`);
          }
        } finally { bmp.close(); }
      }
      p.done++;
      onProgress({ ...p });
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return mapImages(b.snapshot, (ref) => hashes.get(ref) ?? null);
}
