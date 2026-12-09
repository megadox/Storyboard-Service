import Link from "next/link";
import { requireAdmin } from "@/lib/supabase-server";
import { BUCKET } from "@/lib/env";
import { imageUrl, isHash } from "@/lib/images";
import { fmtDate } from "@/lib/format";
import type { WorkRow } from "@/lib/data";
import { createWork } from "../actions";
import { MoveButtons, WorkSearch } from "./ListClient";

const PILL: Record<string, [string, string]> = {
  public: ["p-pub", "공개"], unlisted: ["p-unl", "링크 공개"], draft: ["p-draft", "초안"], archived: ["p-draft", "보관"],
};
const STORAGE_LIMIT = 1024 ** 3; // Supabase Free 1GB

async function storageBytes(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]) {
  let total = 0, count = 0;
  for (let offset = 0; offset < 20000; offset += 1000) {
    const { data } = await supabase.storage.from(BUCKET).list("img", { limit: 1000, offset });
    if (!data?.length) break;
    for (const f of data) { total += (f.metadata as { size?: number } | null)?.size ?? 0; count++; }
    if (data.length < 1000) break;
  }
  return { total, count };
}

export default async function AdminList() {
  const { supabase } = await requireAdmin();
  const [{ data: works }, { data: versions }, usage] = await Promise.all([
    supabase.from("works").select("*").order("sort_order").order("created_at", { ascending: false }),
    supabase.from("work_versions").select("work_id,version,snapshot->chapters"),
    storageBytes(supabase),
  ]);
  const rows = (works ?? []) as WorkRow[];
  const latest = new Map<string, { version: number; scenes: number }>();
  for (const v of (versions ?? []) as { work_id: string; version: number; chapters: { scenes: unknown[] }[] }[]) {
    const cur = latest.get(v.work_id);
    if (!cur || v.version > cur.version)
      latest.set(v.work_id, { version: v.version, scenes: (v.chapters ?? []).reduce((n, c) => n + (c.scenes?.length ?? 0), 0) });
  }
  const pending = rows.filter((w) => { const l = latest.get(w.id); return l && l.version !== w.live_version; }).length;
  const live = rows.filter((w) => w.status === "public" && w.live_version != null).length;
  const pct = Math.min(100, (usage.total / STORAGE_LIMIT) * 100);

  return (
    <>
      <div className="atop">
        <div><div className="crumbs">관리자</div><h1>작품</h1></div>
        <form action={createWork} style={{ display: "flex", gap: 8 }}>
          <input name="title" className="search" placeholder="새 작품 제목" style={{ width: 180 }} />
          <input name="slug" className="search" placeholder="주소 (영문, 선택)" style={{ width: 150 }} />
          <button className="b pri">+ 새 작품</button>
        </form>
      </div>

      <div className="stats">
        <div className="stat"><small>공개 작품</small><b>{live}</b></div>
        <div className="stat"><small>발행 대기 변경</small><b>{pending}</b></div>
        <div className="stat"><small>이미지 저장소 (무료 1GB)</small><b>{(usage.total / 1024 ** 2).toFixed(0)} MB</b><div className="bar"><i style={{ width: `${pct}%` }} /></div></div>
        <div className="stat"><small>저장된 이미지 파일</small><b>{usage.count}</b></div>
      </div>

      <div className="panel">
        <div className="panel-h"><h2>전체 {rows.length}편</h2><WorkSearch /></div>
        <table>
          <thead><tr><th style={{ width: 28 }} /><th>작품</th><th>상태</th><th>버전</th><th>장면</th><th>갱신</th></tr></thead>
          <tbody>
            {rows.map((w, i) => {
              const l = latest.get(w.id);
              const changed = l && l.version !== w.live_version && w.live_version != null;
              const [cls, label] = changed ? ["p-pend", "변경 있음"] : PILL[w.status];
              return (
                <tr key={w.id} data-search={`${w.title} ${w.tags.join(" ")} ${w.slug}`.toLowerCase()}>
                  <td><MoveButtons id={w.id} first={i === 0} last={i === rows.length - 1} /></td>
                  <td>
                    <Link href={`/admin/w/${w.id}`} className="w">
                      {w.cover_image && isHash(w.cover_image)
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={imageUrl(w.cover_image, 400)} alt="" />
                        : <div className={`img g${(i % 6) + 1}`} />}
                      <div><b>{w.title}</b><small>/w/{w.slug}</small></div>
                    </Link>
                  </td>
                  <td><span className={`pill ${cls}`}>{label}</span></td>
                  <td className="tx2">
                    {w.live_version == null ? (l ? `미발행 (v${l.version})` : "미발행") : changed ? `v${w.live_version} → v${l!.version}` : `v${w.live_version}`}
                  </td>
                  <td className="tx2">{l?.scenes ?? "—"}</td>
                  <td className="tx2">{fmtDate(w.updated_at, "short")}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="tx2" style={{ textAlign: "center", padding: 40 }}>작품이 없습니다. 위에서 새 작품을 만드세요.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
