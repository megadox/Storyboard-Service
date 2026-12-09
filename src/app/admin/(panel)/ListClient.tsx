"use client";
import { useTransition } from "react";
import { moveWork } from "../actions";

export function MoveButtons({ id, first, last }: { id: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="ord" aria-busy={pending}>
      <button disabled={first || pending} title="위로" onClick={() => start(async () => { await moveWork(id, -1); })}>▲</button>
      <button disabled={last || pending} title="아래로" onClick={() => start(async () => { await moveWork(id, 1); })}>▼</button>
    </div>
  );
}

/** 표 행을 제목·태그·주소로 거른다 */
export function WorkSearch() {
  return (
    <input
      className="search"
      placeholder="제목·태그 검색"
      onChange={(e) => {
        const q = e.target.value.trim().toLowerCase();
        document.querySelectorAll<HTMLTableRowElement>("tr[data-search]").forEach((tr) => {
          tr.style.display = !q || tr.dataset.search!.includes(q) ? "" : "none";
        });
      }}
    />
  );
}
