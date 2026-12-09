import type { MetadataRoute } from "next";
import { listPublicWorks } from "@/lib/data";
import { SITE_URL } from "@/lib/env";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const works = await listPublicWorks().catch(() => []);
  return [
    { url: `${SITE_URL}/` },
    ...works.map((w) => ({ url: `${SITE_URL}/w/${w.slug}`, lastModified: w.published_at ?? undefined })),
  ];
}
