import type { Config } from "tailwindcss";

const config: Config = {
  // 深色模式：class 策略 + data-theme 屬性雙軌（與 globals.css 的 [data-theme="dark"] 對應）
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "var(--brand)",
          hover: "var(--brand-hover)",
          foreground: "var(--brand-foreground)",
        },
        "brand-foreground": "var(--brand-foreground)",
        "accent-warm": "var(--accent-warm-start)",
        "accent-warm-foreground": "var(--accent-warm-foreground)",
        surface: {
          DEFAULT: "var(--surface)",
          muted: "var(--surface-muted)",
          elevated: "var(--surface-elevated)",
        },
        status: {
          success: "var(--status-success)",
          warning: "var(--status-warning)",
          danger: "var(--status-danger)",
        },
      },
      fontFamily: {
        // 拉丁 → 繁中 → 系統：Geist Sans 先命中拉丁，繁中自動 fallback 到 Noto Sans TC
        sans: ["var(--font-geist-sans)", "var(--font-tc)", "system-ui", "sans-serif"],
        // 等寬：計時器 / kbd / 數據表格使用，避免寬度跳動
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        // 6 階語意字級 — 全站字級階梯的單一事實來源
        display: ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.02em" }],
        title: ["1.5rem", { lineHeight: "1.25", letterSpacing: "-0.015em" }],
        section: ["1.125rem", { lineHeight: "1.35", letterSpacing: "-0.01em" }],
        body: ["0.9375rem", { lineHeight: "1.55", letterSpacing: "0.005em" }],
        caption: ["0.8125rem", { lineHeight: "1.45", letterSpacing: "0.005em" }],
        micro: ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.01em" }],
      },
      boxShadow: {
        "soft-sm": "0 1px 3px 0 var(--shadow-color)",
        "soft-md": "0 4px 12px 0 var(--shadow-color)",
        "soft-lg": "0 8px 24px 0 var(--shadow-color)",
        "glass": "0 8px 32px 0 var(--shadow-color)",
      },
      backdropBlur: {
        glass: "16px",
      },
      transitionDuration: {
        DEFAULT: "200ms",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
      textBalance: {},
      borderRadius: {
        DEFAULT: "8px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "20px",
      },
    },
  },
  plugins: [],
};

export default config;
