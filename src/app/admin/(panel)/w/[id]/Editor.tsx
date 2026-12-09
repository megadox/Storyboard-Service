"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase-browser";
import { loadBundle, uploadBundle, type LoadedBundle, type Progress } from "@/lib/bundle";
import { imageUrl, isHash } from "@/lib/images";
import { fmtDate } from "@/lib/format";
import { diffSnapshots, imageRefs, sceneCount, type Snapshot } from "@/lib/snapshot";
import type { WorkRow, WorkStatus } from "@/lib/data";
import { deleteWork, publish, saveMeta, saveVersion, type ActionResult } from "../../../actions";

export type VersionInfo = { version: number; note: string; image_count: number; created_at: string };

const STATUS_LABEL: [WorkStatus, string][] = [["draft", "초안"], ["public", "공개"], ["unlisted", "링크 공개"], ["archived", "보관"]];

type Msg = { kind: "ok" | "err"; text: string } | null;

export function Editor({ work, versions, latest, siteHost }: {
  work: WorkRow; versions: VersionInfo[]; latest: Snapshot | null; siteHost: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  // ── 번들 업로드 ──
  const [bundle, setBundle] = useState<{ name: string; b: LoadedBundle } | null>(null);
  const [prog, setProg] = useState<Progress | null>(null);
  const [uploading, setUploading] = useState(false);
  const [upMsg, setUpMsg] = useState<Msg>(null);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const diff = useMemo(() => (bundle ? diffSnapshots(latest, bundle.b.snapshot) : null), [bundle, latest]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setUpMsg(null); setProg(null); setBundle(null);
    try {
      const b = await loadBundle(file);
      setBundle({ name: file.name, b });
    } catch (e) {
      setUpMsg({ kind: "err", text: (e as Error).message });
    }
  }

  async function upload() {
    if (!bundle) return;
    setUploading(true); setUpMsg(null);
    try {
      const snap = await uploadBundle(browserClient(), bundle.b, setProg);
      const r = await saveVersion(work.id, snap, note || autoNote());
      if (!r.ok) throw new Error(r.error);
      setUpMsg({ kind: "ok", text: `${r.message} 오른쪽에서 발행하면 공개됩니다.` });
      setBundle(null); setNote("");
      router.refresh();
    } catch (e) {
      setUpMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setUploading(false);
    }
  }

  function autoNote() {
    if (!diff) return "";
    if (diff.isFirst) return `첫 업로드 · ${diff.chapters}장 ${diff.scenes}장면`;
    const parts = [];
    if (diff.chapters) parts.push(`${diff.chapters > 0 ? "+" : ""}${diff.chapters}장`);
    if (diff.scenes) parts.push(`장면 ${diff.scenes > 0 ? "+" : ""}${diff.scenes}`);
    if (diff.changedScenes) parts.push(`장면 ${diff.changedScenes}개 수정`);
    return parts.join(" · ") || "내용 갱신";
  }

  // ── 작품 정보 ──
  const [meta, setMeta] = useState({
    title: work.title, slug: work.slug, logline: work.logline, genre: work.genre,
    length_label: work.length_label, tags: work.tags, cover_image: work.cover_image,
  });
  const [tagInput, setTagInput] = useState("");
  const [metaMsg, setMetaMsg] = useState<Msg>(null);
  const set = <K extends keyof typeof meta>(k: K, v: (typeof meta)[K]) => setMeta((m) => ({ ...m, [k]: v }));
  const show = (setter: (m: Msg) => void) => (r: ActionResult) =>
    setter(r.ok ? { kind: "ok", text: r.message ?? "완료" } : { kind: "err", text: r.error });

  const thumbs = useMemo(() => (latest ? imageRefs(latest).filter(isHash) : []), [latest]);

  // ── 공개 설정 ──
  const latestNo = versions[0]?.version ?? null;
  const [status, setStatus] = useState<WorkStatus>(work.status === "draft" && work.live_version == null ? "public" : work.status);
  const [pubMsg, setPubMsg] = useState<Msg>(null);
  const run = (fn: () => Promise<ActionResult>, setter: (m: Msg) => void) =>
    start(async () => { show(setter)(await fn()); router.refresh(); });

  const publishLabel =
    latestNo == null ? "먼저 번들을 업로드하세요"
    : latestNo !== work.live_version ? `v${latestNo} 발행하기`
    : status !== work.status ? "공개 상태 적용" : `v${latestNo} 다시 발행`;

  return (
    <div className="edit">
      <div>
        <div className="panel">
          <div className="panel-h"><h2>원고 번들 업로드</h2><span className="tx2">Storyboard Maker → 웹 공개용 내보내기</span></div>
          <label
            className={`drop${over ? " over" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
          >
            <b>.sbpub.zip 파일을 여기에 끌어다 놓기</b>
            <small>또는 눌러서 선택 · 브라우저에서 압축을 풀고 검증한 뒤 이미지를 바로 저장소로 올립니다</small>
            <input ref={inputRef} type="file" accept=".zip" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {bundle && diff && (
            <div className="up">
              <div className="r">
                <b>{bundle.name}</b>
                <span className="tx2">{prog ? `이미지 업로드 ${prog.done} / ${prog.total}${prog.skipped ? ` (중복 ${prog.skipped} 건너뜀)` : ""}` : `이미지 ${bundle.b.refs.length}개`}</span>
              </div>
              <div className="prog"><i style={{ width: `${prog && prog.total ? (prog.done / prog.total) * 100 : 0}%` }} /></div>
              <div className="diff">
                {diff.isFirst ? (
                  <>
                    <div className="add">챕터<b>{diff.chapters}</b></div>
                    <div className="add">장면<b>{diff.scenes}</b></div>
                    <div>인물<b>{bundle.b.snapshot.characters.length}</b></div>
                  </>
                ) : (
                  <>
                    <div className={diff.chapters > 0 ? "add" : ""}>챕터<b>{diff.chapters > 0 ? "+" : ""}{diff.chapters}</b></div>
                    <div className={diff.scenes > 0 ? "add" : ""}>장면<b>{diff.scenes > 0 ? "+" : ""}{diff.scenes}</b></div>
                    <div>수정된 장면<b>{diff.changedScenes}</b></div>
                  </>
                )}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <input className="search" style={{ flex: 1, width: "auto" }} placeholder={`변경 메모 (기본: ${autoNote()})`} value={note} onChange={(e) => setNote(e.target.value)} />
                <button className="b pri" disabled={uploading} onClick={upload}>{uploading ? "올리는 중…" : "업로드하고 초안 저장"}</button>
              </div>
            </div>
          )}
          {upMsg && <div className={`msg ${upMsg.kind}`} style={{ whiteSpace: "pre-line" }}>{upMsg.text}</div>}
        </div>

        <div className="panel" style={{ marginTop: 16 }}>
          <div className="panel-h">
            <h2>작품 정보</h2>
            <button className="b" disabled={pending} onClick={() => run(() => saveMeta(work.id, meta), setMetaMsg)}>저장</button>
          </div>
          <div className="form">
            <div className="f full"><label>제목</label><input value={meta.title} onChange={(e) => set("title", e.target.value)} /></div>
            <div className="f full"><label>주소</label>
              <div className="slug"><span>{siteHost}/w/</span><input value={meta.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} /></div>
            </div>
            <div className="f full"><label>로그라인</label><textarea value={meta.logline} onChange={(e) => set("logline", e.target.value)} /></div>
            <div className="f"><label>장르</label><input value={meta.genre} placeholder="미스터리" onChange={(e) => set("genre", e.target.value)} /></div>
            <div className="f"><label>분량</label>
              <select value={meta.length_label} onChange={(e) => set("length_label", e.target.value)}>
                {["", "단편", "중편", "장편", "연재중"].map((x) => <option key={x} value={x}>{x || "—"}</option>)}
              </select>
            </div>
            <div className="f full"><label>태그</label>
              <div className="chips">
                {meta.tags.map((t) => (
                  <span key={t} style={{ cursor: "pointer" }} title="눌러서 삭제" onClick={() => set("tags", meta.tags.filter((x) => x !== t))}>{t} ×</span>
                ))}
                <input
                  value={tagInput} placeholder="+ 추가 (Enter)" style={{ border: 0, padding: "4px 6px", fontSize: 12 }}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && tagInput.trim()) {
                      e.preventDefault();
                      if (!meta.tags.includes(tagInput.trim())) set("tags", [...meta.tags, tagInput.trim()]);
                      setTagInput("");
                    }
                  }}
                />
              </div>
            </div>
          </div>
          {metaMsg && <div className={`msg ${metaMsg.kind}`}>{metaMsg.text}</div>}
        </div>

        <div className="panel" style={{ marginTop: 16 }}>
          <div className="panel-h"><h2>표지 이미지</h2><span className="tx2">최신 버전의 장면·인물 이미지 중에서 선택 후 저장</span></div>
          {thumbs.length ? (
            <div className="thumbs" style={{ paddingTop: 18 }}>
              {thumbs.map((h) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={h} src={imageUrl(h, 400)} alt="" loading="lazy" className={meta.cover_image === h ? "sel" : ""} onClick={() => set("cover_image", h)} />
              ))}
            </div>
          ) : <p className="tx2" style={{ padding: 18 }}>번들을 업로드하면 이미지가 여기에 나타납니다.</p>}
        </div>

        <div style={{ marginTop: 32, textAlign: "right" }}>
          <form action={deleteWork.bind(null, work.id)} onSubmit={(e) => { if (!confirm(`'${work.title}'과(와) 모든 버전을 삭제합니다. 되돌릴 수 없습니다.`)) e.preventDefault(); }}>
            <button className="b sm danger">작품 삭제</button>
          </form>
        </div>
      </div>

      <div className="side">
        <div className="panel cover-prev">
          {meta.cover_image && isHash(meta.cover_image)
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={imageUrl(meta.cover_image, 800)} alt="표지" />
            : <div className="img g1" style={{ aspectRatio: "4/5" }} />}
        </div>
        <div className="panel">
          <div className="pubbox">
            <h2 style={{ fontSize: 14 }}>공개 설정</h2>
            <div className="seg">
              {STATUS_LABEL.map(([k, l]) => (
                <button key={k} className={status === k ? "on" : ""} onClick={() => setStatus(k)}>{l}</button>
              ))}
            </div>
            <button
              className="b pri" disabled={pending || latestNo == null}
              onClick={() => run(() => publish(work.id, latestNo, status), setPubMsg)}
            >{pending ? "처리 중…" : publishLabel}</button>
            <p className="note">
              발행하면 작품 페이지와 홈이 몇 초 안에 다시 생성됩니다.{" "}
              {work.live_version != null ? `현재 공개 중: v${work.live_version}` : "아직 발행되지 않았습니다."}
              {status === "unlisted" && " 링크 공개는 목록·검색에서 빠지고 주소로만 열립니다."}
            </p>
            {work.live_version != null && (
              <p className="note">
                <button className="b sm" disabled={pending} onClick={() => run(() => publish(work.id, null, "draft"), setPubMsg)}>공개 중단</button>
              </p>
            )}
          </div>
          {pubMsg && <div className={`msg ${pubMsg.kind}`}>{pubMsg.text}</div>}
        </div>
        <div className="panel">
          <div className="panel-h"><h2>버전 기록</h2>{latest && <span className="tx2">{latest.chapters.length}장 · {sceneCount(latest)}장면</span>}</div>
          <ul className="vers">
            {versions.length === 0 && <li className="tx2">아직 버전이 없습니다.</li>}
            {versions.map((v) => {
              const live = v.version === work.live_version;
              return (
                <li key={v.version}>
                  <div>
                    v{v.version}{live && <> <span className="live">● 공개 중</span></>}
                    {!live && work.live_version != null && v.version > work.live_version && " · 초안"}
                    <small>{[v.note, fmtDate(v.created_at, "short")].filter(Boolean).join(" · ")}</small>
                  </div>
                  {!live && work.live_version != null && v.version < work.live_version && (
                    <button disabled={pending} onClick={() => {
                      if (confirm(`v${v.version}으로 되돌려 발행합니다.`)) run(() => publish(work.id, v.version, work.status), setPubMsg);
                    }}>되돌리기</button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
