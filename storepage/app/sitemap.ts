import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

// Served at /sitemap.xml: public pages plus every published product.
export const revalidate = 3600; // rebuilt at most once an hour

const STATIC_PAGES = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/products", priority: 0.9, changeFrequency: "daily" },
  { path: "/about-us", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact-us", priority: 0.6, changeFrequency: "monthly" },
  { path: "/delivery-details", priority: 0.5, changeFrequency: "monthly" },
  { path: "/faqs", priority: 0.5, changeFrequency: "monthly" },
  { path: "/refund-policy", priority: 0.3, changeFrequency: "yearly" },
] as const;

async function productEntries(): Promise<MetadataRoute.Sitemap> {
  const backend = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL;
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_API_KEY;
  if (!backend || !key) return [];

  const entries: MetadataRoute.Sitemap = [];
  const limit = 200;
  try {
    for (let offset = 0; offset < 10_000; offset += limit) {
      const res = await fetch(
        `${backend}/store/products?fields=id,updated_at&limit=${limit}&offset=${offset}`,
        { headers: { "x-publishable-api-key": key }, next: { revalidate } }
      );
      if (!res.ok) break;
      const data: { products: { id: string; updated_at?: string }[]; count: number } =
        await res.json();
      for (const product of data.products) {
        entries.push({
          url: `${SITE_URL}/product/${product.id}`,
          lastModified: product.updated_at ? new Date(product.updated_at) : undefined,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
      if (offset + limit >= data.count) break;
    }
  } catch (error) {
    // The backend being down should not break the sitemap; list the static pages only
    console.error("sitemap: could not load products", error);
  }
  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({
    url: `${SITE_URL}${page.path === "/" ? "" : page.path}`,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
  return [...pages, ...(await productEntries())];
}
