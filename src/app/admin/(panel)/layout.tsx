import Link from "next/link";
import { requireAdmin } from "@/lib/supabase-server";
import { SITE_NAME } from "@/lib/env";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "관리자", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="adm">
      <aside>
        <span className="brand">{SITE_NAME} <small style={{ fontSize: 10, letterSpacing: 2, color: "#8a867b" }}>ADMIN</small></span>
        <Link href="/admin" className="on"><span className="ico" />작품</Link>
        <a href="/" target="_blank" rel="noreferrer"><span className="ico" />사이트 보기 ↗</a>
        <div className="sp" />
        <div className="who">
          <i />
          <div>
            <div style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</div>
            <form action={signOut}><button>로그아웃</button></form>
          </div>
        </div>
      </aside>
      <div className="amain">{children}</div>
    </div>
  );
}
