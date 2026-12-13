/**
 * PublishedSnapshot — 로컬 Storyboard Maker의 "웹 공개용 내보내기" 번들 계약.
 * 원천은 Storyboard-Maker/src/lib/schemas.ts (추가 예정). 바뀌면 이 파일도 함께 고친다.
 *
 * 번들(.sbpub.zip) 구조
 *   snapshot.json        BundleSnapshot (이미지 참조 = 번들 내 경로, 예: images/c1-s2.png)
 *   images/*             png / jpg / webp
 *
 * 저장 형태(work_versions.snapshot)는 이미지 참조가 콘텐츠 해시로 바뀐 StoredSnapshot.
 */
import { z } from "zod";

/** 공개되면 안 되는 필드. 어디에 있든 발견되면 번들을 거부한다. 공개 본문은 chapters[].text 로만 받는다. */
export const FORBIDDEN_KEYS = [
  "raw_text", "rawText", "manuscript", "body", "evidence", "prompt", "prompts",
  "apiKey", "api_key", "provider", "jobs", "llm", "notes_private",
] as const;

const text = (max: number) => z.string().max(max);
const imageRef = z.string().min(1).max(300).nullable().optional();

export const SceneSchema = z.object({
  no: z.number().int().min(1),
  title: text(200).default(""),
  summary: text(2000).default(""),
  image: imageRef,
}).strict();

export const ChapterSchema = z.object({
  no: z.number().int().min(1),
  title: text(200),
  summary: text(4000).default(""),
  /** 장 본문(공개 원고). 문단은 빈 줄로 구분 */
  text: text(200000).optional(),
  scenes: z.array(SceneSchema).max(60).default([]),
}).strict();

export const CharacterSchema = z.object({
  name: text(100),
  role: text(100).default(""),
  description: text(1000).default(""),
  image: imageRef,
}).strict();

export const SnapshotSchema = z.object({
  format: z.literal("sbpub"),
  schemaVersion: z.literal(1),
  exportedAt: z.string().optional(),
  work: z.object({
    title: text(200).min(1),
    logline: text(1000).default(""),
    synopsis: text(20000).default(""),
    genre: text(50).default(""),
    lengthLabel: text(50).default(""),
    mood: text(100).default(""),
    tags: z.array(text(30)).max(20).default([]),
  }).strict(),
  chapters: z.array(ChapterSchema).max(200),
  characters: z.array(CharacterSchema).max(80).default([]),
}).strict();

export type Snapshot = z.infer<typeof SnapshotSchema>;
export type Chapter = z.infer<typeof ChapterSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type Character = z.infer<typeof CharacterSchema>;

/** 금지 필드 경로 목록. 비어 있으면 통과. */
export function findForbiddenKeys(value: unknown, path = "$"): string[] {
  const hits: string[] = [];
  const forbidden = new Set<string>(FORBIDDEN_KEYS);
  const walk = (v: unknown, p: string) => {
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`));
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (forbidden.has(k)) hits.push(`${p}.${k}`);
        walk(x, `${p}.${k}`);
      }
    }
  };
  walk(value, path);
  return hits;
}

export type ParseResult = { ok: true; snapshot: Snapshot } | { ok: false; errors: string[] };

export function parseSnapshot(raw: unknown): ParseResult {
  const forbidden = findForbiddenKeys(raw);
  if (forbidden.length) return { ok: false, errors: forbidden.map((p) => `공개 금지 필드: ${p}`) };
  const r = SnapshotSchema.safeParse(raw);
  if (!r.success) {
    return { ok: false, errors: r.error.issues.slice(0, 10).map((i) => `${i.path.join(".") || "$"}: ${i.message}`) };
  }
  return { ok: true, snapshot: r.data };
}

/** 스냅샷에 등장하는 모든 이미지 참조 */
export function imageRefs(s: Snapshot): string[] {
  const refs = new Set<string>();
  for (const c of s.chapters) for (const sc of c.scenes) if (sc.image) refs.add(sc.image);
  for (const ch of s.characters) if (ch.image) refs.add(ch.image);
  return [...refs];
}

/** 이미지 참조를 치환한 새 스냅샷 */
export function mapImages(s: Snapshot, f: (ref: string) => string | null): Snapshot {
  const m = (r: string | null | undefined) => (r ? f(r) : null);
  return {
    ...s,
    chapters: s.chapters.map((c) => ({ ...c, scenes: c.scenes.map((sc) => ({ ...sc, image: m(sc.image) })) })),
    characters: s.characters.map((ch) => ({ ...ch, image: m(ch.image) })),
  };
}

export type SnapshotDiff = { chapters: number; scenes: number; changedScenes: number; isFirst: boolean };

/** 이전 버전 대비 변경 요약 (관리자 업로드 화면) */
export function diffSnapshots(prev: Snapshot | null, next: Snapshot): SnapshotDiff {
  const count = (s: Snapshot) => s.chapters.reduce((n, c) => n + c.scenes.length, 0);
  if (!prev) return { chapters: next.chapters.length, scenes: count(next), changedScenes: 0, isFirst: true };
  const key = (c: number, s: number) => `${c}:${s}`;
  const old = new Map<string, Scene>();
  for (const c of prev.chapters) for (const s of c.scenes) old.set(key(c.no, s.no), s);
  let changed = 0;
  for (const c of next.chapters)
    for (const s of c.scenes) {
      const o = old.get(key(c.no, s.no));
      if (o && (o.summary !== s.summary || o.title !== s.title || o.image !== s.image)) changed++;
    }
  return {
    chapters: next.chapters.length - prev.chapters.length,
    scenes: count(next) - count(prev),
    changedScenes: changed,
    isFirst: false,
  };
}

export function sceneCount(s: Snapshot): number {
  return s.chapters.reduce((n, c) => n + c.scenes.length, 0);
}
