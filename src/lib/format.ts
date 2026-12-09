export const fmtDate = (iso: string | null | undefined, style: "dot" | "short" = "dot") => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return style === "short" ? `${p(d.getMonth() + 1)}.${p(d.getDate())}` : `${d.getFullYear()}. ${p(d.getMonth() + 1)}. ${p(d.getDate())}`;
};
export const yearOf = (iso: string | null | undefined) => (iso ? String(new Date(iso).getFullYear()) : "");
