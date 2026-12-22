import type { Chapter, Scene } from "./snapshot";

export type ReadItem =
  | { kind: "p"; text: string }
  | { kind: "scene"; scene: Scene }
  | { kind: "break" };

/** 씬 구분선: 별표만 있는 문단 (Storyboard-Maker src/lib/scene-break.ts 와 같은 규칙) */
const BREAK_LINE = /^[ \t]*[＊*✱](?:[ \t]*[＊*✱]){0,2}[ \t]*$/;
export const isSceneBreak = (p: string) => BREAK_LINE.test(p.trim());

export function paragraphs(text: string | undefined): string[] {
  return (text ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/**
 * 장 본문 사이에 씬 위치(앵커 + 이미지)를 끼워 넣는다.
 * - 본문의 씬 구분선(＊) 수가 씬 수 - 1 과 맞으면 그 자리를 씬 시작으로 쓴다.
 * - 맞지 않으면(구분선이 없던 예전 원고 등) 문단을 씬 수로 고르게 나눠 위치를 정하고,
 *   남은 구분선은 장면 전환 표시로 그린다.
 */
export function weave(ch: Pick<Chapter, "text" | "scenes">): ReadItem[] {
  const ps = paragraphs(ch.text);
  const scenes = [...ch.scenes].sort((a, b) => a.no - b.no);
  const breaks = ps.filter(isSceneBreak).length;

  if (scenes.length > 1 && breaks === scenes.length - 1) {
    const out: ReadItem[] = [{ kind: "scene", scene: scenes[0] }];
    let k = 0;
    for (const p of ps) {
      if (isSceneBreak(p)) {
        const s = scenes[++k];
        // 이미지가 없는 씬은 전환 표시 + 앵커만 남긴다
        if (!s.image) out.push({ kind: "break" });
        out.push({ kind: "scene", scene: s });
      } else out.push({ kind: "p", text: p });
    }
    return out;
  }

  const body = ps.map((p) => (isSceneBreak(p) ? null : p));
  const at = new Map<number, Scene[]>();
  scenes.forEach((s, k) => {
    const i = body.length ? Math.floor((k * body.length) / scenes.length) : 0;
    at.set(i, [...(at.get(i) ?? []), s]);
  });
  const out: ReadItem[] = [];
  for (let i = 0; i < Math.max(body.length, 1); i++) {
    for (const s of at.get(i) ?? []) out.push({ kind: "scene", scene: s });
    if (i < body.length) out.push(body[i] === null ? { kind: "break" } : { kind: "p", text: body[i]! });
  }
  return out;
}

export const chapterId = (no: number) => `ch-${no}`;
export const sceneId = (ch: number, sc: number) => `ch-${ch}-s-${sc}`;
