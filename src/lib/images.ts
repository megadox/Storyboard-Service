import { IMAGE_WIDTHS } from "./env";

/** 이미지 해시 → 저장 경로 / 공개 URL. 해시 기반이라 내용이 바뀌면 주소도 바뀐다(영구 캐시 가능). */
export const storagePath = (hash: string, w: number) => `img/${hash}-${w}.webp`;
export const imageUrl = (hash: string, w: number) => `/img/${hash}-${w}.webp`;
export const srcSet = (hash: string) => IMAGE_WIDTHS.map((w) => `${imageUrl(hash, w)} ${w}w`).join(", ");
export const isHash = (v: string) => /^[a-f0-9]{16,64}$/.test(v);
