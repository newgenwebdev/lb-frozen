import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

// Hosts that may serve product/brand/review images. Uploaded files are served
// by the bucket (NEXT_PUBLIC_BUCKET_URL) or, in local dev, by the Medusa
// backend itself (NEXT_PUBLIC_API_URL, e.g. http://localhost:9000/static/...).
const envUrls = [
  process.env.NEXT_PUBLIC_BUCKET_URL || "https://bucket-production-917c.up.railway.app",
  process.env.NEXT_PUBLIC_API_URL,
].filter(Boolean) as string[];

const envPatterns: RemotePattern[] = envUrls.flatMap((raw) => {
  try {
    const url = new URL(raw);
    return [{ protocol: url.protocol.replace(":", "") as "http" | "https", hostname: url.hostname, pathname: "/**" }];
  } catch {
    return [];
  }
});

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      ...envPatterns,
      { protocol: "https", hostname: "*.up.railway.app", pathname: "/**" },
      { protocol: "https", hostname: "media.lbfrozenfood.com", pathname: "/**" },
      // Local development (any port)
      { protocol: "http", hostname: "localhost", pathname: "/**" },
      { protocol: "http", hostname: "127.0.0.1", pathname: "/**" },
    ],
  },
};

export default nextConfig;
