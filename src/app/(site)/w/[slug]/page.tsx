import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture, seedOf } from "@/components/Picture";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { coverOf } from "@/lib/cover";
import { getPublicWork, listPublicWorks } from "@/lib/data";
import { imageUrl, isHash } from "@/lib/images";
import { fmtDate } from "@/lib/format";
import { sceneCount, type Scene } from "@/lib/snapshot";

export const dynamic = "force-static";
// 목록에 없는 링크 공개(unlisted) 작품은 첫 요청 때 생성 후 캐시된다.
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const works = await listPublicWorks().catch(() => []);
  return works.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = await getPublicWork((await params).slug);
  if (!w) return {};
  const cover = coverOf(w);
  return {
    title: w.title,
    description: w.logline,
    robots: w.status === "unlisted" ? { index: false, follow: false } : undefined,
    openGraph: { title: w.title, description: w.logline, images: cover && isHash(cover) ? [imageUrl(cover, 1600)] : undefined },
  };
}

/** 목업의 편집 레이아웃: wide(8)+tall(4), half+half 반복. 마지막에 혼자 남으면 전체 폭 */
function layout(n: number): string[] {
  const pat = ["wide", "tall", "half", "half"];
  const out = Array.from({ length: n }, (_, i) => pat[i % 4]);
  if (n % 2 === 1) out[n - 1] = "solo";
  return out;
}

export default async function WorkPage({ params }: Props) {
  const { slug } = await params;
  const w = await getPublicWork(slug);
  if (!w) notFound();
  const s = w.snapshot;
  const all = await listPublicWorks();
  const idx = all.findIndex((x) => x.slug === w.slug);
  const next = all.length > 1 ? all[(idx + 1) % all.length] : null;
  const seed = seedOf(w.slug);

  return (
    <section className="pub">
      <div className="whero">
        <Picture hash={coverOf(w)} seed={seed} eager />
        <div className="shade" />
        <div className="topbar"><SiteHeader light /></div>
        <div className="in">
          <span className="eyebrow">{[w.genre, w.length_label].filter(Boolean).join(" · ")}</span>
          <h1>{w.title}</h1>
          <p>{w.logline}</p>
        </div>
      </div>

      <div className="wrap">
        <div className="facts">
          <div>장르<b>{w.genre || "—"}</b></div>
          <div>분량<b>{s.chapters.length}장 · {sceneCount(s)}장면</b></div>
          <div>분위기<b>{s.work.mood || "—"}</b></div>
          <div>최종 갱신<b>{fmtDate(w.published_at)}</b></div>
        </div>

        {s.work.synopsis && (
          <div className="syn">
            <span className="eyebrow">Synopsis</span>
            <div className="body">
              {s.work.synopsis.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        )}

        {s.chapters.map((c) => {
          const withImg = c.scenes.filter((x) => x.image);
          const textOnly = c.scenes.filter((x) => !x.image);
          const cls = layout(withImg.length);
          return (
            <section className="chap" key={c.no}>
              <div className="chap-h">
                <span className="no">{String(c.no).padStart(2, "0")}</span>
                <div><h3>{c.title}</h3>{c.summary && <p>{c.summary}</p>}</div>
              </div>
              {withImg.length > 0 && (
                <div className="board">
                  {withImg.map((sc, i) => (
                    <SceneFig key={sc.no} sc={sc} cls={cls[i]} seed={seed + c.no * 7 + sc.no} />
                  ))}
                </div>
              )}
              {textOnly.length > 0 && (
                <div className="chap-h" style={{ marginTop: withImg.length ? 32 : 0, marginBottom: 0 }}>
                  <span />
                  <div>
                    {textOnly.map((sc) => (
                      <figcaption key={sc.no}><span>S{sc.no}</span>{sc.summary}</figcaption>
                    ))}
                  </div>
                </div>
              )}
              {c.text && (
                <details className="read">
                  <summary>본문 읽기 <small>{c.text.replace(/\s/g, "").length.toLocaleString("ko-KR")}자</small></summary>
                  <div className="prose">
                    {c.text.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
                  </div>
                </details>
              )}
            </section>
          );
        })}

        {s.characters.length > 0 && (
          <section className="cast">
            <span className="eyebrow">Characters</span>
            <div className="cast-grid">
              {s.characters.map((ch, i) => (
                <div className="person" key={ch.name + i}>
                  <Picture hash={ch.image} seed={seed + i * 3} sizes="(max-width:900px) 50vw, 300px" alt={ch.name} />
                  <h4>{ch.name}</h4>
                  {ch.role && <div className="role">{ch.role}</div>}
                  {ch.description && <p>{ch.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {next && next.slug !== w.slug && (
        <Link className="next" href={`/w/${next.slug}`}>
          <span className="eyebrow">다음 작품</span>
          <h3>{next.title} →</h3>
        </Link>
      )}
      <SiteFooter />
    </section>
  );
}

function SceneFig({ sc, cls, seed }: { sc: Scene; cls: string; seed: number }) {
  const sizes = cls === "wide" ? "(max-width:900px) 100vw, 800px" : cls === "solo" ? "100vw" : "(max-width:900px) 100vw, 600px";
  return (
    <figure className={cls}>
      <Picture hash={sc.image} seed={seed} sizes={sizes} alt={sc.title || `장면 ${sc.no}`} />
      <figcaption><span>S{sc.no}</span>{sc.summary}</figcaption>
    </figure>
  );
}
