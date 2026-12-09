"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

export type ShelfItem = {
  slug: string; title: string; logline: string; genre: string; lengthLabel: string; year: string; cover: React.ReactNode;
};

export function Shelf({ items }: { items: ShelfItem[] }) {
  const genres = useMemo(() => [...new Set(items.map((i) => i.genre).filter(Boolean))], [items]);
  const [g, setG] = useState<string | null>(null);
  const shown = g ? items.filter((i) => i.genre === g) : items;
  return (
    <>
      <div className="shelf-head" id="collection">
        <div><span className="eyebrow">Collection</span><h2>모든 작품</h2></div>
        {genres.length > 1 && (
          <div className="filters">
            <button className={g === null ? "on" : ""} onClick={() => setG(null)}>전체</button>
            {genres.map((x) => (
              <button key={x} className={g === x ? "on" : ""} onClick={() => setG(x)}>{x}</button>
            ))}
          </div>
        )}
      </div>
      <div className="shelf">
        {shown.map((w) => (
          <Link key={w.slug} href={`/w/${w.slug}`} className="card">
            <div className="frame">{w.cover}</div>
            <div className="row"><span>{[w.genre, w.lengthLabel].filter(Boolean).join(" · ")}</span><span>{w.year}</span></div>
            <h3>{w.title}</h3>
            <p>{w.logline}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
