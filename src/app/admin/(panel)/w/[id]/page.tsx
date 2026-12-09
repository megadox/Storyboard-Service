import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase-server";
import { SnapshotSchema } from "@/lib/snapshot";
import type { WorkRow } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { Editor, type VersionInfo } from "./Editor";

export default async function EditWork({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: work } = await supabase.from("works").select("*").eq("id", id).maybeSingle<WorkRow>();
  if (!work) notFound();
  const { data: versions } = await supabase.from("work_versions")
    .select("version,note,image_count,created_at").eq("work_id", id).order("version", { ascending: false });
  const latestNo = versions?.[0]?.version;
  let latest = null;
  if (latestNo != null) {
    const { data } = await supabase.from("work_versions").select("snapshot").eq("work_id", id).eq("version", latestNo).single();
    const r = SnapshotSchema.safeParse(data?.snapshot);
    latest = r.success ? r.data : null;
  }
  return (
    <>
      <div className="atop">
        <div>
          <div className="crumbs"><Link href="/admin">작품</Link> / {work.title}</div>
          <h1>작품 편집</h1>
        </div>
        <div>
          {work.live_version != null && (work.status === "public" || work.status === "unlisted") && (
            <a className="b" href={`/w/${work.slug}`} target="_blank" rel="noreferrer">공개 페이지 ↗</a>
          )}
        </div>
      </div>
      <Editor
        work={work}
        versions={(versions ?? []) as VersionInfo[]}
        latest={latest}
        siteHost={SITE_URL.replace(/^https?:\/\//, "")}
      />
    </>
  );
}
