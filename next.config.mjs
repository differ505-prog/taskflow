/** @type {import('next').NextConfig} */
import { withSentryConfig } from "@sentry/nextjs";
import withSerwistInit from "@serwist/next";

// Bundle Analyzer — 階段 6 量測用,只設 ANALYZE=true 時啟用
// 用法:ANALYZE=true npm run build → 產出 .next/analyze/*.html
const withBundleAnalyzer = process.env.ANALYZE === "true"
  ? (await import("@next/bundle-analyzer")).default({ enabled: true })
  : (nextConfig) => nextConfig;

// Serwist — 現代 PWA Service Worker
// ⚠️ 護欄（見 src/app/sw.ts）：
// - clientsClaim: false、runtimeCaching: []、navigationPreload: false
//   → 絕不攔截 Next.js App Router 的 RSC / HTML 導航請求（Safari 卡死防線）
// - 開發模式停用（`next dev --turbopack` 相容性）
const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

const nextConfig = {
  reactStrictMode: true,
  // 🔑 告訴 Next.js 15 不要把 firebase-admin 打包進 bundle，
  // 讓它在 runtime 走 Node.js require()。
  // 沒設這個會導致 firebase-admin 模組載入時 throw，500 連 try-catch 都接不到。
  serverExternalPackages: ["firebase-admin"],

  // 🔒 Security Headers (B 階段 1 / §10 首選 A)
  // - CSP 中等嚴格：保留 'unsafe-inline' / 'unsafe-eval' 是 Next.js 15 RSC + Tailwind JIT 必要
  // - 階段 4 接入 Sentry 後需補 https://*.sentry.io 到 connect-src / script-src
  // - 階段 6 bundle 瘦身後若移除 posthog，可縮 connect-src / script-src
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const csp = [
      "default-src 'self'",
      // script-src: Next.js RSC payload + PostHog + Vercel Analytics + Sentry (預留)
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://us.i.posthog.com https://*.vercel-scripts.com https://*.sentry.io",
      // style-src: Tailwind JIT inline style 必要
      "style-src 'self' 'unsafe-inline'",
      // img-src: 允許 https: 因為任務附件可能有外鏈；data: / blob: 給 avatar / 上傳預覽
      "img-src 'self' data: blob: https:",
      // font-src: data: 給 icon font inline
      "font-src 'self' data:",
      // connect-src: Supabase REST + Realtime (wss) + PostHog + Vercel Analytics + Sentry (預留) +
      //                  Firestore REST (firestore.googleapis.com) + Google Identity (googleapis.com) + WebChannel (wss://*.firebaseio.com)
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://us.i.posthog.com https://*.vercel-scripts.com https://*.sentry.io https://firestore.googleapis.com https://*.googleapis.com wss://*.firebaseio.com",
      // frame-src: 允許 OmniSonic 音樂播放器的 iframe
      "frame-src 'self' https://music-focus-environment.vercel.app https://omnisonic.vibelist.work",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      // report-uri: 接收 CSP 違規報告（XSS 嘗試失敗時觸發）
      "report-uri /api/csp-report",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          // ⚠️ 不再對所有路由設 immutable Cache-Control
          // API 路由：应由各 route 自己设 Cache-Control（如 webcal 的 private max-age=300）
          // 静态资源：Next.js 会自动对 _next/static/* 设 immutable，无需手动重复
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
          // dev 環境不送 HSTS，避免影響本機其他服務
          ...(isProd
            ? []
            : [{ key: "Strict-Transport-Security", value: "max-age=0" }]),
        ],
      },
      // 🔒 /public/* 靜態資源長期快取（icon / sounds / manifest）
      // 檔名帶 hash 故可安全設 immutable；PWA 重複造訪不再打 ETag round-trip
      {
        source: "/:path.(png|jpg|jpeg|gif|webp|svg|mp3|wav|woff2?|ttf|ico|json)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default withSerwist(withBundleAnalyzer(withSentryConfig(nextConfig, {
  // Sentry 提供的 source map upload 設定(只在 CI 環境用)
  // 沒設 SENTRY_AUTH_TOKEN 時 silent skip
  silent: !process.env.SENTRY_AUTH_TOKEN,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
})));