export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "밤의 서재";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const BUCKET = "works";
export const IMAGE_WIDTHS = [400, 800, 1600] as const;

/** Supabase 미설정 시 공개 페이지는 샘플 데이터로 렌더한다(로컬 미리보기용). */
export const hasSupabase = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
