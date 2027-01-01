import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://pagead2.googlesyndication.com https://www.googleadservices.com https://*.adtrafficquality.google",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "media-src 'self' blob: https:",
      "connect-src 'self' https: wss:",
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://*.adtrafficquality.google https://www.google.com https://widget.eczaneleri.org https://eczaneleri.org https://*.eczaneleri.org https://yandex.com.tr https://*.yandex.com.tr https://yandex.ru https://*.yandex.ru https://yandex.com https://*.yandex.com https://yandex.net https://*.yandex.net https://yastatic.net https://*.yastatic.net",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@sentry/node"],
  images: {
    // AVIF kodlamak paylaşımlı sunucuda işlemciyi çok yorar.
    formats: ["image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "secim2024-storage.ntv.com.tr",
        pathname: "/secimsonuc2024/live/assets/img/candidate/**",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
        pathname: "/api/**",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "toktasoft.com",
        pathname: "/api/**",
      },
      {
        protocol: "https",
        hostname: "www.gazeteler.tv",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "gazeteler.tv",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "yerel.gazeteler.tv",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "static.hurriyet.com.tr",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "duzceradikal.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.duzceradikal.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "darkslategrey-kudu-152481.hostingersite.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.hostingersite.com",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/uploads/:path*",
          destination: "/api/uploads/:path*",
        },
      ],
    };
  },
  async headers() {
    const longCache = [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ];
    return [
      { source: "/brand/:path*", headers: longCache },
      { source: "/partiler/:path*", headers: longCache },
      { source: "/reklam/:path*", headers: longCache },
      { source: "/wp-content/uploads/:path*", headers: longCache },
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      { source: "/bolge-haberleri", destination: "/bolge-kategorileri", permanent: true },
      { source: "/bolge-haberleri/:path*", destination: "/bolge-kategorileri/:path*", permanent: true },
      { source: "/siyaset-partiler", destination: "/siyasi-partiler", permanent: true },
      { source: "/siyaset-partiler/:path*", destination: "/siyasi-partiler/:path*", permanent: true },
      { source: "/gizlilik", destination: "/sayfa/gizlilik", permanent: true },
      { source: "/kvkk", destination: "/sayfa/kvkk", permanent: true },
      { source: "/kullanim-kosullari", destination: "/sayfa/kullanim-kosullari", permanent: true },
    ];
  },
};

export default nextConfig;
