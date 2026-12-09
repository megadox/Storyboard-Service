import type { PublicWork } from "./data";

/** 표지: 지정된 표지 → 첫 장면 이미지 → 없음(자리표시) */
export const coverOf = (w: Pick<PublicWork, "cover_image" | "snapshot">) =>
  w.cover_image ?? w.snapshot.chapters.flatMap((c) => c.scenes).find((s) => s.image)?.image ?? null;
