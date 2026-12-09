import { BUCKET } from "@/lib/env";
import { serviceClient } from "@/lib/supabase-public";

/**
 * 비공개 Storage의 이미지를 Vercel CDN으로 서빙한다.
 * 파일명이 콘텐츠 해시라 내용이 바뀌지 않으므로 1년 immutable 캐시 → Supabase egress는 캐시 미스 때만.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9]{16,64}-(400|800|1600)\.webp$/.test(file)) return new Response("not found", { status: 404 });
  const { data, error } = await serviceClient().storage.from(BUCKET).download(`img/${file}`);
  if (error || !data) return new Response("not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  return new Response(data.stream(), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "CDN-Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
