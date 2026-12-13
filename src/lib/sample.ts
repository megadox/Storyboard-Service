/** Supabase 미설정 시 공개 페이지 미리보기용 샘플. 이미지 없음 → 그라디언트 자리표시. */
import type { PublicWork } from "./data";
import type { Snapshot } from "./snapshot";

const snap = (
  title: string, logline: string, genre: string, lengthLabel: string, synopsis: string,
  chapters: Snapshot["chapters"], characters: Snapshot["characters"] = [], mood = "",
): Snapshot => ({
  format: "sbpub", schemaVersion: 1,
  work: { title, logline, synopsis, genre, lengthLabel, mood, tags: [] },
  chapters, characters,
});

const sc = (no: number, summary: string) => ({ no, title: "", summary, image: "sample" });

const base = {
  tags: [], cover_image: null, status: "public" as const, live_version: 1,
  created_at: "2026-01-01T00:00:00Z",
};

export const SAMPLE_WORKS: PublicWork[] = [
  {
    ...base, id: "s1", slug: "lighthouse", sort_order: 0,
    title: "등대지기의 마지막 겨울", genre: "미스터리", length_label: "장편",
    logline: "섬의 등대가 꺼진 밤, 실종된 형을 찾으러 온 동생은 마을 전체가 같은 거짓말을 하고 있다는 걸 알게 된다.",
    updated_at: "2026-12-01T00:00:00Z", published_at: "2026-12-01T00:00:00Z",
    snapshot: snap(
      "등대지기의 마지막 겨울",
      "섬의 등대가 꺼진 밤, 실종된 형을 찾으러 온 동생은 마을 전체가 같은 거짓말을 하고 있다는 걸 알게 된다.",
      "미스터리", "장편",
      "겨울 끝자락, 사진작가 도윤은 연락이 끊긴 형 도현을 찾아 남해의 작은 섬에 도착한다. 형은 이 섬 등대의 마지막 등대지기였다.\n\n선착장의 어부도, 민박집 여주인 해순도, 섬의 유일한 경찰 강 순경도 형을 모른다고 말한다. 그러나 찢겨 나간 등대 일지의 마지막 세 쪽과 해순의 열쇠 꾸러미에 매달린 똑같은 열쇠 두 개가, 섬이 무언가를 숨기고 있음을 말해 준다.",
      [
        { no: 1, title: "꺼진 불빛", summary: "도윤이 섬에 도착한다. 선착장의 누구도 형의 이름을 모른다고 한다.",
          text: "배가 선착장에 닿았을 때 섬은 이미 저물고 있었다.\n\n도윤은 형의 이름을 세 번 물었고, 세 번 모두 같은 대답을 들었다. 그런 사람은 없다고.",
          scenes: [
          sc(1, "해가 지기 전 마지막 배에서 내린 사람은 도윤 하나였다. 선착장 끝, 등대는 불이 꺼진 채 서 있었다."),
          sc(2, "어부들은 형의 사진을 한참 들여다보다가, 하나같이 고개를 저었다."),
          sc(3, "해순은 방을 내주며 웃었다. 열쇠 꾸러미에서 같은 모양의 열쇠 두 개가 부딪혔다."),
          sc(4, "자정 무렵, 꺼져 있던 등대에 아주 잠깐 불이 들어왔다."),
        ] },
        { no: 2, title: "등대 일지", summary: "등대에 오른 도윤은 마지막 세 쪽이 찢겨 나간 일지를 발견한다.", scenes: [
          sc(1, "나선 계단은 백열네 칸. 형은 매일 이 계단을 두 번 올랐다."),
          sc(2, "일지의 마지막 줄 — “오늘도 배는 오지 않았다. 그래도 불은 켠다.”"),
        ] },
      ],
      [
        { name: "도윤", role: "주인공", description: "형이 보낸 마지막 엽서 한 장만 들고 섬에 온 사진작가.", image: null },
        { name: "도현", role: "실종된 등대지기", description: "말수가 적고 기록을 남기는 사람. 일지는 그의 유일한 목소리였다.", image: null },
        { name: "해순", role: "민박집 주인", description: "모두에게 친절하지만, 열쇠를 하나 더 가지고 있다.", image: null },
        { name: "강 순경", role: "섬의 경찰", description: "섬에서 일어나는 모든 일을 알고, 아무것도 기록하지 않는다.", image: null },
      ],
      "고요, 서늘함",
    ),
  },
  {
    ...base, id: "s2", slug: "orbital-gardener", sort_order: 1,
    title: "궤도 위의 정원사", genre: "SF", length_label: "단편",
    logline: "폐기 예정 정거장에 남은 마지막 식물학자와, 그를 철거하러 온 로봇.",
    updated_at: "2026-11-14T00:00:00Z", published_at: "2026-11-14T00:00:00Z",
    snapshot: snap("궤도 위의 정원사", "폐기 예정 정거장에 남은 마지막 식물학자와, 그를 철거하러 온 로봇.", "SF", "단편",
      "정거장의 마지막 정원에는 지구에서 사라진 종자가 자란다.",
      [{ no: 1, title: "마지막 수확", summary: "철거 로봇이 도착한다.", scenes: [sc(1, "도킹 경보가 정원의 고요를 깨뜨렸다."), sc(2, "로봇은 철거 명령서를 읽기 전에 토마토 잎을 먼저 만졌다.")] }]),
  },
  {
    ...base, id: "s3", slug: "nameless-forest", sort_order: 2,
    title: "숲이 이름을 잊은 날", genre: "판타지", length_label: "연재중",
    logline: "이름을 빼앗긴 숲의 정령과 기록관 견습생의 여정.",
    updated_at: "2026-10-30T00:00:00Z", published_at: "2026-10-30T00:00:00Z",
    snapshot: snap("숲이 이름을 잊은 날", "이름을 빼앗긴 숲의 정령과 기록관 견습생의 여정.", "판타지", "연재중", "",
      [{ no: 1, title: "빈 페이지", summary: "기록관의 지도에서 숲의 이름이 지워진다.", scenes: [sc(1, "잉크가 저절로 말라 사라졌다.")] }]),
  },
  {
    ...base, id: "s4", slug: "four-pm-piano", sort_order: 3,
    title: "오후 네 시의 피아노", genre: "드라마", length_label: "중편",
    logline: "조율사가 낡은 아파트에서 매일 같은 시각 울리는 피아노 소리를 쫓는다.",
    updated_at: "2025-09-02T00:00:00Z", published_at: "2025-09-02T00:00:00Z",
    snapshot: snap("오후 네 시의 피아노", "조율사가 낡은 아파트에서 매일 같은 시각 울리는 피아노 소리를 쫓는다.", "드라마", "중편", "",
      [{ no: 1, title: "반음 낮은 라", summary: "소리는 매일 같은 음에서 멈춘다.", scenes: [sc(1, "네 시 정각, 위층에서 첫 음이 들렸다.")] }]),
  },
];
