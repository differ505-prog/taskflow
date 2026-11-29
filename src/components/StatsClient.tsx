"use client";

import { useMemo, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import {
  Sparkles, CheckCircle2, Flame, Trophy,
  TrendingUp, TrendingDown, Calendar, Star, Zap,
  Lock, ArrowUpRight, Heart, Minus
} from "lucide-react";
import { Task } from "@/lib/types";
import { getTasks } from "@/lib/storage";
import { getLocalToday, toLocalDateString } from "@/lib/dateUtils";
import { useAuth } from "@/lib/AuthContext";
import { useRhythmSettings } from "@/hooks/useRhythmSettings";
import { Skeleton } from "@/components/Skeleton";
import { Badge } from "@/components/ui/Badge";

function useTaskStats() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = getTasks();
    setTasks(stored);
    setIsLoaded(true);
  }, []);

  return { tasks, isLoaded };
}

// 計算每週完成數
function calcWeeklyDone(tasks: Task[]): { thisWeek: number; lastWeek: number; bestDay: { date: string; count: number } } {
  const now = new Date();
  const startOfThisWeek = new Date(now);
  startOfThisWeek.setDate(now.getDate() - now.getDay());
  startOfThisWeek.setHours(0, 0, 0, 0);

  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfThisWeek.getDate() - 7);

  const dayCount: Record<string, number> = {};

  tasks.forEach((t) => {
    if (t.status === "done" && t.completedAt) {
      // completedAt 為 UTC ISO 字串，須轉成本地日期後比對，
      // 否則 UTC+8 凌晨 0–8 點會與本地日曆錯位 1 天
      const key = toLocalDateString(new Date(t.completedAt));
      dayCount[key] = (dayCount[key] || 0) + 1;
    }
  });

  let thisWeek = 0;
  let lastWeek = 0;
  let bestDay = { date: "", count: 0 };

  Object.entries(dayCount).forEach(([date, count]) => {
    // date 已是本地日期字串，補成當地 00:00 再比對週界線
    const d = new Date(`${date}T00:00:00`);
    if (d >= startOfThisWeek) thisWeek += count;
    else if (d >= startOfLastWeek) lastWeek += count;

    if (count > bestDay.count) bestDay = { date, count };
  });

  return { thisWeek, lastWeek, bestDay };
}

// 里程碑訊息
const MILESTONES = [  { threshold: 1, emoji: "🌱", message: "好的開始！完成第一個任務" },
  { threshold: 5, emoji: "⭐", message: "5 個任務已被消滅" },
  { threshold: 10, emoji: "🎯", message: "雙位數達成！你是認真的" },
  { threshold: 25, emoji: "🔥", message: "25 個任務完成，節奏正在形成" },
  { threshold: 50, emoji: "🏆", message: "50 個成就解鎖！真正的行動者" },
  { threshold: 100, emoji: "👑", message: "100 個任務！大師級執行力" },
];

function getMilestoneMessage(doneCount: number) {
  const reached = MILESTONES.filter((m) => doneCount >= m.threshold);
  if (reached.length === 0) return null;
  return reached[reached.length - 1];
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (dateStr === getLocalToday()) return "今天";
  if (dateStr === toLocalDateString(yesterday)) return "昨天";

  return `${d.getMonth() + 1}/${d.getDate()} ${["日", "一", "二", "三", "四", "五", "六"][d.getDay()]}`;
}

/** 近 7 天完成節奏資料 */
interface RhythmPoint {
  /** YYYY-MM-DD */
  date: string;
  /** 軸標籤（星期） */
  label: string;
  /** 完整標籤（Tooltip 用） */
  fullLabel: string;
  count: number;
}

/**
 * 計算近 7 天（今天往回推）的每日完成數
 * 回傳固定 7 個資料點（含 0 完成的日子），讓圖表節奏完整可讀
 */
function calcRhythm(tasks: Task[]): RhythmPoint[] {
  const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
  const dayCount: Record<string, number> = {};

  tasks.forEach((t) => {
    if (t.status === "done" && t.completedAt) {
      // completedAt 為 UTC ISO 字串，須轉成本地日期後比對，
      // 否則 UTC+8 凌晨 0–8 點會與本地日曆錯位 1 天
      const key = toLocalDateString(new Date(t.completedAt));
      dayCount[key] = (dayCount[key] || 0) + 1;
    }
  });

  const points: RhythmPoint[] = [];
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    points.push({
      date: key,
      label: WEEKDAYS[d.getDay()],
      fullLabel: `${d.getMonth() + 1}/${d.getDate()}（週${WEEKDAYS[d.getDay()]}）`,
      count: dayCount[key] || 0,
    });
  }
  return points;
}

/** 圖表用 Tooltip — 深淺主題皆走 CSS Token */
function RhythmTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: RhythmPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div
      className="rounded-lg px-3 py-2 text-[12px]"
      style={{
        background: "var(--surface-elevated)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-md)",
      }}
    >
      <p style={{ color: "var(--text-tertiary)" }}>{point.fullLabel}</p>
      <p className="font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
        完成 {point.count} 個任務
      </p>
    </div>
  );
}

/** 統計頁載入骨架屏 — 取代純 spinner */
function StatsSkeleton() {
  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--surface-muted)" }}
      role="status"
      aria-label="載入中"
    >
      <header className="sticky top-0 z-40 glass">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 h-16">
            <Skeleton className="w-8 h-8 rounded-xl" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card px-5 py-5 space-y-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
        <div className="card px-5 py-5 space-y-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-[200px] w-full rounded-xl" />
        </div>
        <div className="card px-5 py-5 space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-4 w-40" />
        </div>
      </main>
    </div>
  );
}

export default function StatsClient() {
  const { isAdmin, isPro, isBeta, isFree } = useAuth();
  const { tasks, isLoaded } = useTaskStats();
  const { settings: rhythmSettings } = useRhythmSettings();
  const isLocked = isFree;

  const stats = useMemo(() => {
    if (!isLoaded) return null;

    const done = tasks.filter((t) => t.status === "done");
    const todayKey = getLocalToday();
    const todayDone = done.filter(
      (t) => t.completedAt && toLocalDateString(new Date(t.completedAt)) === todayKey
    ).length;
    const weekly = calcWeeklyDone(tasks);
    const doneCount = done.length;
    const milestone = getMilestoneMessage(doneCount);

    const thisWeekPct = weekly.lastWeek > 0
      ? Math.round(((weekly.thisWeek - weekly.lastWeek) / weekly.lastWeek) * 100)
      : weekly.thisWeek > 0 ? 100 : 0;

    const outputByUnitMap: Record<string, number> = {};
    let totalFocusMinutes = 0;
    for (const t of tasks) {
      totalFocusMinutes += t.focusMinutes || 0;
      if (t.outputTarget) {
        const unit = t.outputTarget.unit || "項";
        outputByUnitMap[unit] = (outputByUnitMap[unit] || 0) + (t.outputCount ?? 0);
      }
    }
    const outputTotals = Object.entries(outputByUnitMap).map(([unit, count]) => ({ unit, count }));

    const themeStats = rhythmSettings.themeDays
      .filter((td) => Boolean(td.tag && td.tag.trim()))
      .map((td) => {
        const tag = td.tag!.trim();
        const completed = done.filter((t) => t.tags.includes(tag)).length;
        return {
          id: td.id,
          emoji: td.emoji,
          label: td.label,
          tag,
          completed,
        };
      });

    const rhythm = calcRhythm(tasks);

    return { doneCount, todayDone, weekly, milestone, thisWeekPct, outputTotals, totalFocusMinutes, themeStats, rhythm };
  }, [tasks, isLoaded, rhythmSettings.themeDays]);

  if (!isLoaded) {
    return <StatsSkeleton />;
  }

  // Free 用戶鎖定畫面（但給一個免費預覽）
  if (isLocked) {
    return (
      <div className="min-h-screen">
        <header className="sticky top-0 z-40 glass">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 h-16">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "var(--brand-tint)" }}>
                <Sparkles className="w-4 h-4" style={{ color: "var(--brand)" }} aria-hidden="true" />
              </div>
              <h1 className="text-[17px] font-semibold text-[var(--text-primary)]">多巴胺金庫</h1>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* 免費預覽：只展示 streak 和簡單成就 */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="card px-8 py-8 text-center"
            role="region"
            aria-label="多巴胺金庫預覽"
          >
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: "var(--status-warning-tint)" }}>
              <Flame className="w-7 h-7" style={{ color: "var(--status-warning)" }} aria-hidden="true" />
            </div>
            <h2 className="text-[18px] font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
              追蹤你的多巴胺足跡
            </h2>
            <p className="text-[14px] mb-6" style={{ color: "var(--text-secondary)" }}>
              完成任務不是為了消除罪惡感，
              <br />
              而是為了大腦獲得獎賞。
            </p>

            {stats && stats.doneCount > 0 && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl mb-4" style={{ background: "var(--brand-tint)" }}>
                <span className="text-[24px]">🌱</span>
                <div className="text-left">
                  <p className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>
                    你已完成 {stats.doneCount} 個任務
                  </p>
                  <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                    {stats.todayDone > 0 ? `今天已完成 ${stats.todayDone} 個任務` : "今天開始你的旅程"}
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-xl p-5" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <p className="text-[13px] font-medium mb-3" style={{ color: "var(--text-primary)" }}>
                解鎖完整金庫
              </p>
              <ul className="text-[13px] text-left space-y-2 mb-5" style={{ color: "var(--text-secondary)" }}>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" style={{ color: "var(--status-success)" }} /> 每週 vs 上週對比</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" style={{ color: "var(--status-success)" }} /> 連續完成天數</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" style={{ color: "var(--status-success)" }} /> 成就里程碑</li>
              </ul>
              <button
                disabled
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-medium opacity-60 cursor-not-allowed"
                style={{ background: "var(--status-warning-tint)", color: "var(--status-warning)" }}
                aria-label="升級 PRO（敬請期待）"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                升級 PRO 解鎖
              </button>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  // PRO / Beta / Admin 完整金庫
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 glass">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 h-16">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "var(--brand-tint)" }}>
              <Sparkles className="w-4 h-4" style={{ color: "var(--brand)" }} aria-hidden="true" />
            </div>
            <h1 className="text-[17px] font-semibold text-[var(--text-primary)]">多巴胺金庫</h1>
            {!isFree && (
              <Badge tone={isPro ? "warning" : "neutral"}>
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                {isPro ? "PRO" : isAdmin ? "Admin" : "Beta"}
              </Badge>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">

        {/* 成就里程碑卡片（最強正向激勵） */}
        {stats && stats.milestone && (
          <motion.div
            className="rounded-2xl px-6 py-5 text-center"
            style={{
              background: "linear-gradient(135deg, var(--status-warning-tint), var(--brand-tint))",
              border: "1px solid var(--border-hover)",
            }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
            role="status"
            aria-label={`達成里程碑：${stats.milestone.message}`}
          >
            <p className="text-[40px] mb-2">{stats.milestone.emoji}</p>
            <p className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
              {stats.milestone.message}
            </p>
            <p className="text-[12px] mt-1" style={{ color: "var(--text-tertiary)" }}>
              {stats.doneCount} 個任務已被你消滅
            </p>
          </motion.div>
        )}

        {/* 核心快樂指標 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* 今日完成 */}
          <motion.div
            className="card px-5 py-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
                今日完成
              </span>
              <CheckCircle2 className="w-4 h-4" style={{ color: "var(--status-success)" }} aria-hidden="true" />
            </div>
            <div className="flex items-end gap-2">
              <span className="text-[32px] font-bold leading-none font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
                {stats?.todayDone ?? 0}
              </span>
              <span className="text-[14px] pb-1" style={{ color: "var(--text-secondary)" }}>個</span>
            </div>
            <p className="text-[12px] mt-1.5" style={{ color: "var(--text-tertiary)" }}>
              {stats && stats.todayDone > 0
                ? "✨ 今天已經開始累積獎勵"
                : "完成一個任務來啟動今日"}
            </p>
          </motion.div>

          {/* 本週戰績 */}
          <motion.div
            className="card px-5 py-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
                本週完成
              </span>
              <Calendar className="w-4 h-4" style={{ color: "var(--brand)" }} aria-hidden="true" />
            </div>
            <div className="flex items-end gap-2">
              <span className="text-[32px] font-bold leading-none font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
                {stats?.weekly.thisWeek ?? 0}
              </span>
              <span className="text-[14px] pb-1" style={{ color: "var(--text-secondary)" }}>個</span>
            </div>
            {stats && stats.thisWeekPct !== 0 && (
              <div className="flex items-center gap-1 mt-1.5">
                {stats.thisWeekPct > 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5" style={{ color: "var(--status-success)" }} aria-hidden="true" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" style={{ color: "var(--text-tertiary)" }} aria-hidden="true" />
                )}
                <span
                  className="text-[12px] font-mono tabular-nums"
                  style={{
                    color: stats.thisWeekPct > 0 ? "var(--status-success)" : "var(--text-tertiary)",
                  }}
                >
                  {stats.thisWeekPct > 0
                    ? `較上週 +${stats.thisWeekPct}%`
                    : `較上週 -${Math.abs(stats.thisWeekPct)}%`}
                </span>
              </div>
            )}
          </motion.div>

          {/* 最佳日 */}
          <motion.div
            className="card px-5 py-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
                最佳單日
              </span>
              <Trophy className="w-4 h-4" style={{ color: "var(--status-warning)" }} aria-hidden="true" />
            </div>
            <div className="flex items-end gap-2">
              <span className="text-[32px] font-bold leading-none font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
                {stats?.weekly.bestDay.count ?? 0}
              </span>
              <span className="text-[14px] pb-1" style={{ color: "var(--text-secondary)" }}>個</span>
            </div>
            <p className="text-[12px] mt-1.5" style={{ color: "var(--text-tertiary)" }}>
              {stats?.weekly.bestDay.date ? formatDate(stats.weekly.bestDay.date) : "還沒有記錄"}
            </p>
          </motion.div>
        </div>

        {/* 近 7 天完成節奏 — 互動式圓角柱狀圖 */}
        {stats && (
          <motion.div
            className="card px-5 py-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.16 }}
          >
            <div className="flex items-center justify-between mb-1">
              <p className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
                近 7 天完成節奏
              </p>
              <span className="text-[11px] tabular-nums" style={{ color: "var(--text-tertiary)" }}>
                共 {stats.rhythm.reduce((sum, p) => sum + p.count, 0)} 個
              </span>
            </div>

            {stats.rhythm.some((p) => p.count > 0) ? (
              <>
                <div className="w-full h-[200px]" role="img" aria-label="近 7 天完成節奏柱狀圖">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      data={stats.rhythm}
                      margin={{ top: 12, right: 4, bottom: 0, left: -22 }}
                    >
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: "var(--text-tertiary)", fontSize: 11 }}
                        dy={4}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                        tick={{ fill: "var(--text-tertiary)", fontSize: 11 }}
                        width={44}
                      />
                      <Tooltip
                        content={<RhythmTooltip />}
                        cursor={{ fill: "var(--hover-bg)" }}
                      />
                      <Bar
                        dataKey="count"
                        radius={[8, 8, 4, 4]}
                        maxBarSize={40}
                        animationDuration={600}
                      >
                        {stats.rhythm.map((point) => (
                          <Cell
                            key={point.date}
                            fill={
                              point.count > 0 ? "var(--brand)" : "var(--surface-hover)"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[12px] mt-1" style={{ color: "var(--text-tertiary)" }}>
                  {stats.rhythm[6].count > 0
                    ? "今天已經有進度 — 節奏正在形成。"
                    : "今天還沒開始，選一件最小的先動手。"}
                </p>
              </>
            ) : (
              /* 零紀錄 — 溫柔空狀態引導 */
              <div className="py-10 text-center">
                <div
                  className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center"
                  style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                  aria-hidden="true"
                >
                  <Zap className="w-5 h-5" />
                </div>
                <p className="text-[13px] font-medium mb-1" style={{ color: "var(--text-primary)" }}>
                  節奏還沒開始
                </p>
                <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  完成第一個任務，這裡就會長出你的節奏。
                </p>
                <Link
                  href="/"
                  className="btn-primary inline-flex items-center justify-center min-h-[44px] px-5 mt-4 text-[13px] font-medium"
                >
                  前往禪模式開始第一件
                </Link>
              </div>
            )}
          </motion.div>
        )}

        {/* 產出區 */}
        {stats && (
          <motion.div
            className="card px-5 py-5 space-y-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.18 }}
          >
            <p className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
              產出
            </p>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 tabular-nums">
              {stats.outputTotals.map((item) => (
                <div key={item.unit} className="flex items-baseline gap-1.5">
                  <span className="text-[24px] font-bold leading-none" style={{ color: "var(--text-primary)" }}>
                    {item.count}
                  </span>
                  <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {item.unit}
                  </span>
                </div>
              ))}
              <div className="flex items-baseline gap-1.5">
                <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>專注</span>
                <span className="text-[24px] font-bold leading-none" style={{ color: "var(--text-primary)" }}>
                  {stats.totalFocusMinutes}
                </span>
                <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>分</span>
              </div>
            </div>

            {stats.themeStats.length > 0 && (
              <div className="pt-2 border-t flex flex-wrap gap-x-5 gap-y-2 text-[13px] tabular-nums" style={{ borderColor: "var(--border)" }}>
                {stats.themeStats.map((ts) => (
                  <div key={ts.id} className="inline-flex items-center gap-1.5">
                    {ts.emoji && <span>{ts.emoji}</span>}
                    <span style={{ color: "var(--text-secondary)" }}>{ts.label}</span>
                    <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                      {ts.completed}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* 本週回顧 / 上週對比 */}
        {stats && stats.weekly.lastWeek > 0 && (
          <motion.div
            className="card px-5 py-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <p className="text-[12px] font-medium uppercase tracking-wide mb-4" style={{ color: "var(--text-tertiary)" }}>
              本週 vs 上週
            </p>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-[13px] mb-1" style={{ color: "var(--text-tertiary)" }}>上週</p>
                <p className="text-[24px] font-bold" style={{ color: "var(--text-secondary)" }}>{stats.weekly.lastWeek}</p>
              </div>
              <div className="flex-1 flex items-center justify-center">
                {stats.thisWeekPct > 0 ? (
                  <div className="flex flex-col items-center gap-1">
                    <TrendingUp className="w-5 h-5" style={{ color: "var(--status-success)" }} aria-hidden="true" />
                    <span className="text-[13px] font-medium" style={{ color: "var(--status-success)" }}>+{stats.thisWeekPct}%</span>
                    <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>較上週</span>
                  </div>
                ) : stats.thisWeekPct < 0 ? (
                  <div className="flex flex-col items-center gap-1">
                    <TrendingDown className="w-5 h-5" style={{ color: "var(--text-tertiary)" }} aria-hidden="true" />
                    <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>-{Math.abs(stats.thisWeekPct)}%</span>
                    <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>較上週</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <Minus className="w-5 h-5" style={{ color: "var(--text-tertiary)" }} aria-hidden="true" />
                    <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>持平</span>
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-[13px] mb-1" style={{ color: "var(--text-tertiary)" }}>本週</p>
                <p className="text-[24px] font-bold" style={{ color: "var(--text-primary)" }}>{stats.weekly.thisWeek}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* 總結語（正向心理學） */}
        {stats && stats.doneCount > 0 && (
          <motion.div
            className="rounded-2xl px-6 py-4 text-center"
            style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                {stats.doneCount}
              </span>{" "}
              個任務被標記為完成。
              <br />
              你的大腦正在分泌多巴胺，每一次完成都是一次獎賞。
            </p>
          </motion.div>
        )}

        {/* 空狀態 */}
        {stats && stats.doneCount === 0 && (
          <motion.div
            className="card py-16 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: "var(--brand-tint)" }}>
              <Heart className="w-7 h-7" style={{ color: "var(--brand)" }} aria-hidden="true" />
            </div>
            <p className="text-[16px] font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
              你的金庫是空的
            </p>
            <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              完成第一個任務，開始累積多巴胺
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
