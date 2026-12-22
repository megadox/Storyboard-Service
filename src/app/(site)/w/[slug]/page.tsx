import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture, seedOf } from "@/components/Picture";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { coverOf } from "@/lib/cover";
import { getPublicWork, listPublicWorks } from "@/lib/data";
import { imageUrl, isHash } from "@/lib/images";
import { fmtDate } from "@/lib/format";
import { sceneCount } from "@/lib/snapshot";
import { chapterId, sceneId, weave } from "@/lib/weave";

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

        <div className="reader">
          <aside className="toc">
            <Link href="/" className="home">← 홈으로</Link>
            <details open>
              <summary>목차</summary>
              <ol>
                {s.chapters.map((c) => (
                  <li key={c.no}>
                    <a href={`#${chapterId(c.no)}`}><span>{String(c.no).padStart(2, "0")}</span>{c.title || `${c.no}장`}</a>
                    {c.scenes.length > 0 && (
                      <ol>
                        {c.scenes.map((sc) => (
                          <li key={sc.no}><a href={`#${sceneId(c.no, sc.no)}`}>{sc.title || `장면 ${sc.no}`}</a></li>
                        ))}
                      </ol>
                    )}
                  </li>
                ))}
              </ol>
            </details>
          </aside>

          <div className="text">
            {s.chapters.map((c) => (
              <section className="rchap" id={chapterId(c.no)} key={c.no}>
                <div className="rh">
                  <span className="no">{String(c.no).padStart(2, "0")}</span>
                  <h3>{c.title}</h3>
                </div>
                {weave(c).map((it, i) =>
                  it.kind === "p" ? (
                    <p key={i}>{it.text}</p>
                  ) : it.kind === "break" ? (
                    <div className="sbreak" key={i} aria-hidden>＊</div>
                  ) : (
                    <div className="anchor" id={sceneId(c.no, it.scene.no)} key={i}>
                      {it.scene.image && (
                        <figure>
                          <Picture hash={it.scene.image} seed={seed + c.no * 7 + it.scene.no} sizes="(max-width:900px) 100vw, 760px" alt={it.scene.title || `장면 ${it.scene.no}`} />
                        </figure>
                      )}
                    </div>
                  ),
                )}
              </section>
            ))}
          </div>
        </div>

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
