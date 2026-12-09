import "server-only";
import { cache } from "react";
import { hasSupabase } from "./env";
import { publicClient } from "./supabase-public";
import { SAMPLE_WORKS } from "./sample";
import { SnapshotSchema, type Snapshot } from "./snapshot";

/** Supabase 미설정일 때 샘플은 개발 모드(또는 USE_SAMPLE_DATA=1)에서만 */
const useSample = () => process.env.NODE_ENV !== "production" || process.env.USE_SAMPLE_DATA === "1";

export type WorkStatus = "draft" | "public" | "unlisted" | "archived";

export type WorkRow = {
  id: string;
  slug: string;
  title: string;
  logline: string;
  genre: string;
  length_label: string;
  tags: string[];
  cover_image: string | null;
  status: WorkStatus;
  sort_order: number;
  live_version: number | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type PublicWork = WorkRow & { snapshot: Snapshot };

const COLS =
  "id,slug,title,logline,genre,length_label,tags,cover_image,status,sort_order,live_version,created_at,updated_at,published_at";

/** 홈 목록: status=public + 발행됨, 순서대로 (unlisted 제외) */
export const listPublicWorks = cache(async (): Promise<PublicWork[]> => {
  if (!hasSupabase()) return useSample() ? SAMPLE_WORKS : [];
  const db = publicClient();
  const { data: works, error } = await db
    .from("works")
    .select(COLS)
    .eq("status", "public")
    .not("live_version", "is", null)
    .order("sort_order")
    .order("published_at", { ascending: false });
  if (error) throw new Error(`works 조회 실패: ${error.message}`);
  const out: PublicWork[] = [];
  for (const w of (works ?? []) as WorkRow[]) {
    const snap = await loadSnapshot(w.id, w.live_version!);
    if (snap) out.push({ ...w, snapshot: snap });
  }
  return out;
});

/** 작품 페이지: public 또는 unlisted */
export const getPublicWork = cache(async (slug: string): Promise<PublicWork | null> => {
  if (!hasSupabase()) return useSample() ? SAMPLE_WORKS.find((w) => w.slug === slug) ?? null : null;
  const db = publicClient();
  const { data: w } = await db.from("works").select(COLS).eq("slug", slug).maybeSingle<WorkRow>();
  if (!w || w.live_version == null) return null;
  const snap = await loadSnapshot(w.id, w.live_version);
  return snap ? { ...w, snapshot: snap } : null;
});

async function loadSnapshot(workId: string, version: number): Promise<Snapshot | null> {
  const { data } = await publicClient()
    .from("work_versions")
    .select("snapshot")
    .eq("work_id", workId)
    .eq("version", version)
    .maybeSingle<{ snapshot: unknown }>();
  if (!data) return null;
  const r = SnapshotSchema.safeParse(data.snapshot);
  return r.success ? r.data : null;
}
