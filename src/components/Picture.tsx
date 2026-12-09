import { imageUrl, isHash, srcSet } from "@/lib/images";

/** 해시 이미지면 WebP srcset, 없으면 목업과 같은 그라디언트 자리표시. 부모(.img)가 크기를 정한다. */
export function Picture({
  hash, seed = 0, sizes = "100vw", alt = "", className = "", eager = false,
}: { hash?: string | null; seed?: number; sizes?: string; alt?: string; className?: string; eager?: boolean }) {
  const g = `g${(Math.abs(seed) % 6) + 1}`;
  return (
    <div className={`img ${g} ${className}`}>
      {hash && isHash(hash) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="fill"
          src={imageUrl(hash, 800)}
          srcSet={srcSet(hash)}
          sizes={sizes}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
      ) : null}
    </div>
  );
}

/** 문자열 → 안정적인 정수 (자리표시 색 고르기) */
export const seedOf = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7);
