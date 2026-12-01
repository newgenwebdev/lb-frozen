import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

// Allow images served by the configured backend / bucket (e.g. local uploads
// in development, which are served from http://localhost:<port>/static/...).
const extraPatterns: RemotePattern[] = [];
for (const raw of [
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL,
  process.env.NEXT_PUBLIC_BUCKET_URL,
]) {
  if (!raw) continue;
  try {
    const u = new URL(raw);
    extraPatterns.push({
      protocol: u.protocol.replace(":", "") as "http" | "https",
      hostname: u.hostname,
      port: u.port,
      pathname: "/**",
    });
  } catch {
    // ignore invalid URL
  }
}
if (process.env.NODE_ENV !== "production") {
  extraPatterns.push(
    { protocol: "http", hostname: "localhost", pathname: "/**" },
    { protocol: "http", hostname: "127.0.0.1", pathname: "/**" }
  );
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      ...extraPatterns,
      {
        protocol: 'https',
        hostname: 'media.lbfrozenfood.com',
        port: '',
        pathname: '/lb-frozen/**',
      },
      {
        protocol: 'https',
        hostname: 'bucket-production-e243.up.railway.app',
        port: '',
        pathname: '/lb-frozen/**',
      },
      {
        protocol: 'https',
        hostname: '*.up.railway.app',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default withNextIntl(nextConfig);
