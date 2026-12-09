import type { Metadata } from "next";
import { Inter, Noto_Serif_KR } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import "./globals.css";

const serif = Noto_Serif_KR({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-serif", display: "swap", preload: false });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: "Storyboard Maker로 만든 이야기와 장면들",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
