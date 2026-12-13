import { describe, expect, it } from "vitest";
import { diffSnapshots, findForbiddenKeys, imageRefs, mapImages, parseSnapshot, type Snapshot } from "@/lib/snapshot";

const base = (): Snapshot => ({
  format: "sbpub", schemaVersion: 1,
  work: { title: "T", logline: "", synopsis: "", genre: "", lengthLabel: "", mood: "", tags: [] },
  chapters: [{ no: 1, title: "c1", summary: "", scenes: [
    { no: 1, title: "", summary: "a", image: "images/a.png" },
    { no: 2, title: "", summary: "b", image: null },
  ] }],
  characters: [{ name: "n", role: "", description: "", image: "images/a.png" }],
});

describe("parseSnapshot", () => {
  it("유효한 번들을 통과시킨다", () => {
    expect(parseSnapshot(base()).ok).toBe(true);
  });
  it("원고 원문·근거·프롬프트 필드를 어디서든 거부한다", () => {
    const s = base() as unknown as { chapters: Record<string, unknown>[] };
    s.chapters[0].raw_text = "원고";
    const r = parseSnapshot(s);
    expect(r.ok).toBe(false);
    expect(findForbiddenKeys({ a: [{ evidence: 1 }], prompt: 2 })).toEqual(["$.a[0].evidence", "$.prompt"]);
  });
  it("장 본문(text)을 받는다", () => {
    const s = base();
    s.chapters[0].text = "첫 문단\n\n둘째 문단";
    const r = parseSnapshot(s);
    expect(r.ok && r.snapshot.chapters[0].text).toBe("첫 문단\n\n둘째 문단");
  });
  it("모르는 필드를 거부한다(strict)", () => {
    expect(parseSnapshot({ ...base(), extra: 1 }).ok).toBe(false);
  });
  it("형식 표식이 없으면 거부한다", () => {
    expect(parseSnapshot({ ...base(), format: "x" }).ok).toBe(false);
  });
});

describe("이미지 참조", () => {
  it("중복 없이 모으고 치환한다", () => {
    const s = base();
    expect(imageRefs(s)).toEqual(["images/a.png"]);
    const m = mapImages(s, () => "abc");
    expect(m.chapters[0].scenes[0].image).toBe("abc");
    expect(m.chapters[0].scenes[1].image).toBeNull();
    expect(m.characters[0].image).toBe("abc");
  });
});

describe("diffSnapshots", () => {
  it("첫 업로드", () => {
    expect(diffSnapshots(null, base())).toEqual({ chapters: 1, scenes: 2, changedScenes: 0, isFirst: true });
  });
  it("추가·수정 장면을 센다", () => {
    const next = base();
    next.chapters[0].scenes[0].summary = "changed";
    next.chapters.push({ no: 2, title: "c2", summary: "", scenes: [{ no: 1, title: "", summary: "x", image: null }] });
    expect(diffSnapshots(base(), next)).toEqual({ chapters: 1, scenes: 1, changedScenes: 1, isFirst: false });
  });
});
