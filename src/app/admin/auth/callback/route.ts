import { NextResponse } from "next/server";
import { sessionClient } from "@/lib/supabase-server";

/** 매직링크 → 세션 교환 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await sessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/admin", url.origin));
  }
  return NextResponse.redirect(new URL("/admin/login?e=auth", url.origin));
}
