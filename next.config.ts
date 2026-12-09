import type { NextConfig } from "next";

const config: NextConfig = {
  // Vercel Hobby 이미지 최적화 한도를 쓰지 않는다. WebP 3단계는 업로드 때 브라우저가 만든다.
  images: { unoptimized: true },
  poweredByHeader: false,
};
export default config;
