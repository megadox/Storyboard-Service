"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, sessionClient } from "@/lib/supabase-server";
import { isHash } from "@/lib/images";
import { imageRefs, parseSnapshot } from "@/lib/snapshot";
import type { WorkStatus } from "@/lib/data";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const STATUSES: WorkStatus[] = ["draft", "public", "unlisted", "archived"];

function revalidateWork(...slugs: (string | null | undefined)[]) {
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  for (const s of new Set(slugs.filter(Boolean))) revalidatePath(`/w/${s}`);
}

export async function createWork(form: FormData) {
  const { supabase } = await requireAdmin();
  const title = String(form.get("title") ?? "").trim() || "제목 없는 작품";
  const base = String(form.get("slug") ?? "").trim().toLowerCase() || `work-${Date.now().toString(36)}`;
  if (!SLUG.test(base)) throw new Error("주소는 영문 소문자·숫자·하이픈만 쓸 수 있습니다.");
  const { data: last } = await supabase.from("works").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("works")
    .insert({ title, slug: base, sort_order: (last?.sort_order ?? -1) + 1 })
    .select("id")
    .single();
  if (error) throw new Error(error.code === "23505" ? "이미 쓰는 주소입니다." : error.message);
  redirect(`/admin/w/${data.id}`);
}

export async function saveMeta(id: string, meta: {
  title: string; slug: string; logline: string; genre: string; length_label: string; tags: string[]; cover_image: string | null;
}): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const slug = meta.slug.trim().toLowerCase();
  if (!SLUG.test(slug)) return { ok: false, error: "주소는 영문 소문자·숫자·하이픈만 쓸 수 있습니다." };
  if (!meta.title.trim()) return { ok: false, error: "제목을 입력하세요." };
  if (meta.cover_image && !isHash(meta.cover_image)) return { ok: false, error: "표지 이미지가 올바르지 않습니다." };
  const { data: prev } = await supabase.from("works").select("slug,live_version").eq("id", id).single();
  const { error } = await supabase.from("works").update({
    title: meta.title.trim().slice(0, 200),
    slug,
    logline: meta.logline.slice(0, 1000),
    genre: meta.genre.slice(0, 50),
    length_label: meta.length_label.slice(0, 50),
    tags: meta.tags.map((t) => t.trim()).filter(Boolean).slice(0, 20),
    cover_image: meta.cover_image,
    updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) return { ok: false, error: error.code === "23505" ? "이미 쓰는 주소입니다." : error.message };
  // 주소가 바뀌면 옛 주소 캐시를 비운다. 그 밖의 변경은 "발행" 때 반영.
  if (prev && prev.slug !== slug && prev.live_version != null) revalidateWork(prev.slug, slug);
  revalidatePath(`/admin/w/${id}`);
  return { ok: true, message: prev?.live_version != null ? "저장했습니다. 공개 페이지에는 발행해야 반영됩니다." : "저장했습니다." };
}

/** 브라우저가 이미지 업로드를 마친 뒤 호출: 스냅샷(이미지 참조=해시)을 새 버전으로 저장 */
export async function saveVersion(id: string, raw: unknown, note: string): Promise<ActionResult & { version?: number }> {
  const { supabase } = await requireAdmin();
  const r = parseSnapshot(raw);
  if (!r.ok) return { ok: false, error: r.errors.join("\n") };
  const refs = imageRefs(r.snapshot);
  const bad = refs.filter((x) => !isHash(x));
  if (bad.length) return { ok: false, error: `업로드되지 않은 이미지 참조: ${bad.slice(0, 3).join(", ")}` };

  const { data: last } = await supabase.from("work_versions").select("version").eq("work_id", id)
    .order("version", { ascending: false }).limit(1).maybeSingle();
  const version = (last?.version ?? 0) + 1;
  const { error } = await supabase.from("work_versions").insert({
    work_id: id, version, snapshot: r.snapshot, image_count: refs.length, note: note.slice(0, 200),
  });
  if (error) return { ok: false, error: error.message };

  // 첫 업로드면 작품 정보 기본값을 번들에서 채운다
  const { data: w } = await supabase.from("works").select("logline,genre,length_label,tags,cover_image").eq("id", id).single();
  if (w) {
    const s = r.snapshot.work;
    const firstImg = r.snapshot.chapters.flatMap((c) => c.scenes).find((x) => x.image)?.image ?? null;
    await supabase.from("works").update({
      logline: w.logline || s.logline,
      genre: w.genre || s.genre,
      length_label: w.length_label || s.lengthLabel,
      tags: w.tags?.length ? w.tags : s.tags,
      cover_image: w.cover_image ?? firstImg,
      updated_at: new Date().toISOString(),
    }).eq("id", id);
  }
  revalidatePath(`/admin/w/${id}`);
  revalidatePath("/admin");
  return { ok: true, version, message: `v${version} 초안을 저장했습니다.` };
}

/** 발행 / 롤백 / 공개 상태 변경: live_version과 status를 바꾸고 홈·작품 페이지를 재생성 */
export async function publish(id: string, version: number | null, status: WorkStatus): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!STATUSES.includes(status)) return { ok: false, error: "알 수 없는 상태" };
  if (version != null) {
    const { data: v } = await supabase.from("work_versions").select("version").eq("work_id", id).eq("version", version).maybeSingle();
    if (!v) return { ok: false, error: `v${version}이 없습니다.` };
  }
  const { data: w, error } = await supabase.from("works").update({
    live_version: version,
    status,
    published_at: version != null ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  }).eq("id", id).select("slug").single();
  if (error) return { ok: false, error: error.message };
  revalidateWork(w.slug);
  revalidatePath(`/admin/w/${id}`);
  revalidatePath("/admin");
  const label = { draft: "초안", public: "공개", unlisted: "링크 공개", archived: "보관" }[status];
  return { ok: true, message: version != null ? `v${version}을(를) ${label} 상태로 발행했습니다.` : `${label} 상태로 바꿨습니다.` };
}

export async function moveWork(id: string, dir: -1 | 1): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { data: list } = await supabase.from("works").select("id,sort_order").order("sort_order").order("created_at", { ascending: false });
  if (!list) return { ok: false, error: "목록 조회 실패" };
  const i = list.findIndex((x) => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return { ok: true };
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((x, k) => (x.sort_order === k ? null : supabase.from("works").update({ sort_order: k }).eq("id", x.id))));
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteWork(id: string): Promise<void> {
  const { supabase } = await requireAdmin();
  const { data: w } = await supabase.from("works").select("slug").eq("id", id).single();
  await supabase.from("works").delete().eq("id", id);
  if (w) revalidateWork(w.slug);
  redirect("/admin");
}

export async function signOut() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
