import Link from "next/link";
import { Picture, seedOf } from "@/components/Picture";
import { Shelf } from "@/components/Shelf";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { coverOf } from "@/lib/cover";
import { listPublicWorks } from "@/lib/data";
import { fmtDate, yearOf } from "@/lib/format";
import { sceneCount } from "@/lib/snapshot";

// 정적 생성. 관리자가 발행하면 revalidatePath('/')로 다시 만든다.
export const dynamic = "force-static";

export default async function Home() {
  const works = await listPublicWorks();
  const [feat, ...rest] = works;
  return (
    <section className="pub">
      <SiteHeader />
      <div className="wrap">
        {!feat ? (
          <p className="empty">아직 공개된 작품이 없습니다.</p>
        ) : (
          <>
            <Link href={`/w/${feat.slug}`} className="feature">
              <Picture hash={coverOf(feat)} seed={seedOf(feat.slug)} sizes="(max-width:900px) 100vw, 57vw" alt="" eager />
              <div className="txt">
                <span className="eyebrow">최신작{feat.genre ? ` · ${feat.genre}` : ""}{feat.length_label ? ` ${feat.length_label}` : ""}</span>
                <h1>{feat.title}</h1>
                <p>{feat.logline}</p>
                <div className="meta">
                  <span><b>{feat.snapshot.chapters.length}</b>챕터</span>
                  <span><b>{sceneCount(feat.snapshot)}</b>장면</span>
                  <span><b>{fmtDate(feat.published_at, "short")}</b>갱신</span>
                </div>
                <span className="arrow">작품 보기</span>
              </div>
            </Link>
            <Shelf
              items={(rest.length ? rest : [feat]).map((w) => ({
                slug: w.slug, title: w.title, logline: w.logline, genre: w.genre, lengthLabel: w.length_label,
                year: yearOf(w.published_at),
                cover: <Picture hash={coverOf(w)} seed={seedOf(w.slug)} sizes="(max-width:900px) 50vw, 400px" />,
              }))}
            />
          </>
        )}
      </div>
      <SiteFooter />
    </section>
  );
}
