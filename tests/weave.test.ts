import { describe, expect, it } from "vitest";
import { weave } from "@/lib/weave";

const sc = (no: number) => ({ no, title: `s${no}`, summary: "", image: `h${no}` });

describe("weave", () => {
  it("씬을 문단 사이에 고르게 끼운다", () => {
    const items = weave({ text: "a\n\nb\n\nc\n\nd", scenes: [sc(2), sc(1)] });
    expect(items.map((x) => (x.kind === "p" ? x.text : `S${x.scene.no}`))).toEqual(["S1", "a", "b", "S2", "c", "d"]);
  });
  it("본문이 없으면 씬만 차례로 낸다", () => {
    expect(weave({ text: undefined, scenes: [sc(1), sc(2)] }).map((x) => x.kind)).toEqual(["scene", "scene"]);
  });
  it("문단보다 씬이 많아도 모든 씬을 낸다", () => {
    const items = weave({ text: "a", scenes: [sc(1), sc(2), sc(3)] });
    expect(items.filter((x) => x.kind === "scene")).toHaveLength(3);
  });
});
