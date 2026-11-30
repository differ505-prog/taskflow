"use client";

import { Shield } from "lucide-react";
import { cleanHolidayName } from "@/lib/icsImport";
import { getLocalToday } from "@/lib/dateUtils";

export interface AppShellBannersProps {
  currentView: string;
  externalDateTitleMap?: Record<string, string[]>;
  isReadOnlyShared: boolean;
}

/**
 * AppShellBanners — 任務列表頁頂端的橫幅區
 *
 * - 今天視圖的節慶情境橫幅
 * - Viewer 唯讀提示
 */
export function AppShellBanners({
  currentView,
  externalDateTitleMap,
  isReadOnlyShared,
}: AppShellBannersProps) {
  const todayHoliday =
    currentView === "today" ? externalDateTitleMap?.[getLocalToday()]?.[0] : undefined;

  return (
    <>
      {/* 今天視圖的節慶情境橫幅 (UX 強化) */}
      {todayHoliday && (
        <div
          className="mb-4 px-4 py-3 rounded-2xl flex items-center justify-between"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--brand) 12%, transparent), color-mix(in srgb, var(--status-success) 10%, transparent))",
            border: "1px solid color-mix(in srgb, var(--brand) 20%, transparent)",
          }}
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">🎊</span>
            <p className="text-[14px] font-medium" style={{ color: "var(--brand)" }}>
              今天是 {cleanHolidayName(todayHoliday)}，祝您有個美好的一天！
            </p>
          </div>
        </div>
      )}

      {/* Viewer 唯讀提示 */}
      {isReadOnlyShared && (
        <div
          className="mb-4 px-3 py-2 rounded-xl text-[12px] flex items-center gap-2"
          style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
          role="status"
        >
          <Shield className="w-3.5 h-3.5" />
          你目前是 Viewer（唯讀）。如需編輯請聯絡 Owner。
        </div>
      )}
    </>
  );
}
