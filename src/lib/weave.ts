import type { Chapter, Scene } from "./snapshot";

export type ReadItem =
  | { kind: "p"; text: string }
  | { kind: "scene"; scene: Scene };

export function paragraphs(text: string | undefined): string[] {
  return (text ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/**
 * 장 본문 사이에 씬 위치(앵커 + 이미지)를 끼워 넣는다.
 * 원고에는 씬 경계 표시가 없으므로, 씬 순서대로 문단을 고르게 나눠 각 씬의 시작 지점으로 삼는다.
 * 첫 씬은 본문 맨 앞, k번째 씬은 floor(k·n/씬수) 번째 문단 앞.
 */
export function weave(ch: Pick<Chapter, "text" | "scenes">): ReadItem[] {
  const ps = paragraphs(ch.text);
  const scenes = [...ch.scenes].sort((a, b) => a.no - b.no);
  const at = new Map<number, Scene[]>();
  scenes.forEach((s, k) => {
    const i = ps.length ? Math.floor((k * ps.length) / scenes.length) : 0;
    at.set(i, [...(at.get(i) ?? []), s]);
  });
  const out: ReadItem[] = [];
  const n = Math.max(ps.length, 1);
  for (let i = 0; i < n; i++) {
    for (const s of at.get(i) ?? []) out.push({ kind: "scene", scene: s });
    if (ps[i]) out.push({ kind: "p", text: ps[i] });
  }
  return out;
}

export const chapterId = (no: number) => `ch-${no}`;
export const sceneId = (ch: number, sc: number) => `ch-${ch}-s-${sc}`;
