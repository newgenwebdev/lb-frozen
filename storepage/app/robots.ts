import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

// Served at /robots.txt. Account, checkout and payment pages are kept out of search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/cart",
        "/checkout",
        "/payment",
        "/payment-method",
        "/profile",
        "/orders",
        "/my-address",
        "/wishlist",
        "/otp",
        "/login",
        "/reset-password",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
