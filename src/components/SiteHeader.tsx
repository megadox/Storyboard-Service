import Link from "next/link";
import { SITE_NAME } from "@/lib/env";

export function SiteHeader({ light = false }: { light?: boolean }) {
  return (
    <header>
      <Link href="/" className="brand">
        {SITE_NAME}
        <small style={light ? { color: "#cdc7b9" } : undefined}>Storyboards</small>
      </Link>
      <nav style={light ? { color: "#e6e0d3" } : undefined}>
        <Link href="/">홈</Link>
        <Link href="/#collection">작품</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <span>© {new Date().getFullYear()} {SITE_NAME}</span>
      <span>Storyboard Maker로 만든 이야기들</span>
    </footer>
  );
}
