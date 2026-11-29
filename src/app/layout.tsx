
import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { ConfirmProvider } from "@/hooks/useConfirm";
import { BfcacheHandler } from "@/components/BfcacheHandler";
import { AppProviders } from "@/components/AppProviders";
import { Analytics } from "@vercel/analytics/react";

// 拉丁字體 — Geist（Vercel 設計，幾何無襯線，商業產品級字面）
const geistSans = GeistSans;
// 等寬字體 — Geist Mono（計時器 / kbd 快捷鍵數字不跳動）
const geistMono = GeistMono;

// 繁體中文字型 — 跨平台一致的繁中渲染（避免各系統 fallback 字重不一致）
// preload: false — 中文字型體積大，改由 swap 延遲載入，不阻塞首屏
const notoSansTC = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  preload: false,
  display: "swap",
  variable: "--font-tc",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://vibelist.work"),
  title: {
    default: "VibeList - 任務管理",
    template: "%s | VibeList",
  },
  description: "優雅高效的任務管理工具，讓你輕鬆掌控每一項待辦事項",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "VibeList",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "zh_TW",
    url: "https://vibelist.work/",
    siteName: "VibeList",
    title: "VibeList - 任務管理，優雅高效",
    description:
      "一次只做一件事的極簡任務管理工具。支援循環任務、子任務、番茄鐘、習慣追蹤、PWA 離線使用。",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "VibeList 任務管理",
      },
      {
        url: "/og-image-square.png",
        width: 1200,
        height: 1200,
        alt: "VibeList 任務管理",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VibeList - 任務管理，優雅高效",
    description:
      "一次只做一件事的極簡任務管理工具。支援循環任務、子任務、番茄鐘、習慣追蹤。",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "https://vibelist.work/",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4B5FD1" },
    { media: "(prefers-color-scheme: dark)", color: "#131315" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW" className={`${geistSans.variable} ${geistMono.variable} ${notoSansTC.variable}`} suppressHydrationWarning>
      <head>
        {/* 主題同步：reload 時在 React hydrate 前先讀 localStorage 套用 data-theme，避免白閃 */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("taskflow_theme");var p=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var d=t==="dark"||(t==="system"&&p);document.documentElement.setAttribute("data-theme",d?"dark":"");}catch(e){}})();`,
          }}
        />
        <link rel="icon" href="/icon-192.png?v=2" type="image/png" sizes="192x192" />
        <link rel="shortcut icon" href="/icon-192.png?v=2" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" sizes="180x180" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="VibeList" />
        <meta name="application-name" content="VibeList" />
        <meta name="msapplication-TileColor" content="#4B5FD1" />

      </head>
      <body className="min-h-screen antialiased bg-[var(--surface-muted)]">
        <BfcacheHandler />
        <ConfirmProvider>
          <AppProviders>{children}</AppProviders>
        </ConfirmProvider>
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
