import { serviceClient } from "@/lib/supabase-public";

export const dynamic = "force-dynamic";

/** Vercel Cron 일 1회: Supabase Free 7일 비활성 일시정지 방지용 가벼운 조회 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  const { error } = await serviceClient().from("works").select("id", { head: true, count: "exact" });
  return Response.json({ ok: !error, at: new Date().toISOString() }, { status: error ? 500 : 200 });
}
