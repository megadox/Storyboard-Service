import { describe, expect, it } from "vitest";
import { weave } from "@/lib/weave";

const sc = (no: number) => ({ no, title: `s${no}`, summary: "", image: `h${no}` });

describe("weave", () => {
  it("씬을 문단 사이에 고르게 끼운다", () => {
    const items = weave({ text: "a\n\nb\n\nc\n\nd", scenes: [sc(2), sc(1)] });
    expect(items.map((x) => (x.kind === "scene" ? `S${x.scene.no}` : x.kind === "p" ? x.text : "—"))).toEqual(["S1", "a", "b", "S2", "c", "d"]);
  });
  it("구분선(＊) 수가 맞으면 그 자리에 씬을 둔다", () => {
    const scenes = [sc(1), { ...sc(2), image: null }, sc(3)];
    const items = weave({ text: "a\n\nb\n\n＊\n\nc\n\n* * *\n\nd", scenes });
    expect(items.map((x) => (x.kind === "p" ? x.text : x.kind === "break" ? "—" : `S${x.scene.no}`))).toEqual(["S1", "a", "b", "—", "S2", "c", "S3", "d"]);
  });
  it("구분선 수가 맞지 않으면 고르게 나누고 구분선은 전환 표시로 남긴다", () => {
    const items = weave({ text: "a\n\n＊\n\nb", scenes: [sc(1), sc(2), sc(3)] });
    expect(items.filter((x) => x.kind === "scene")).toHaveLength(3);
    expect(items.some((x) => x.kind === "break")).toBe(true);
  });
  it("본문이 없으면 씬만 차례로 낸다", () => {
    expect(weave({ text: undefined, scenes: [sc(1), sc(2)] }).map((x) => x.kind)).toEqual(["scene", "scene"]);
  });
  it("문단보다 씬이 많아도 모든 씬을 낸다", () => {
    const items = weave({ text: "a", scenes: [sc(1), sc(2), sc(3)] });
    expect(items.filter((x) => x.kind === "scene")).toHaveLength(3);
  });
});
