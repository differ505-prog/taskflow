"use client";

import { useEffect, useMemo, useState } from "react";
import type { Habit } from "@/lib/types";
import { getLocalToday } from "@/lib/dateUtils";
import {
  computeHabitBalance,
  getHeatmapFill,
  getLastRecordedInfo,
} from "@/lib/habitBalance";
import { HabitCheckButton, HabitRowHeader } from "./HabitRowHeader";
import { HabitRowPomodoro, type HabitPomodoroState } from "./HabitRowPomodoro";
import { HabitRowStats } from "./HabitRowStats";
import { HabitRowNotes } from "./HabitRowNotes";
import { HabitRowTimeLogger } from "./HabitRowTimeLogger";
import { HabitRowHeatmap } from "./HabitRowHeatmap";

export interface HabitRowProps {
  habit: Habit;
  date: string;
  /** 真實今天（用於累積目標池結餘計算，跨日時會更新） */
  today: string;
  onCheckin: () => void;
  onDelete: () => void;
  onUpdate: (updates: Partial<Habit>) => void;
  onRestore?: () => void;
  onEdit: () => void;
  /** 番茄膠囊狀態：idle | running | paused | busy-other */
  pomodoroState?: HabitPomodoroState;
  /** 番茄倒數剩餘秒數 */
  pomodoroSecondsLeft?: number;
  onStartPomodoro: (minutes: number) => void;
  /** 僅調整記憶時長（不立即開跑） */
  onSelectPomodoroDuration?: (minutes: number) => void;
  onPausePomodoro: () => void;
  onResumePomodoro: () => void;
  onStopPomodoro: () => void;
  onIncrementPomodoro: () => void;
  onDecrementPomodoro: () => void;
  onLogTime?: (minutes: number) => void;
  /** 儲存當日復盤筆記（所有習慣可用） */
  onSaveNote?: (note: string) => void;
  /** 開啟「休眠至…」選單 */
  onPause?: () => void;
  /** 休眠選單是否展開 */
  pauseMenuOpen?: boolean;
}

/**
 * HabitRow — 單一習慣列（打卡、番茄、時長徽章、復盤筆記、熱力圖）
 */
export function HabitRow({
  habit,
  date,
  today,
  onCheckin,
  onDelete,
  onUpdate,
  onRestore,
  onEdit,
  pomodoroState,
  pomodoroSecondsLeft,
  onStartPomodoro,
  onSelectPomodoroDuration,
  onPausePomodoro,
  onResumePomodoro,
  onStopPomodoro,
  onIncrementPomodoro,
  onDecrementPomodoro,
  onLogTime,
  onSaveNote,
  onPause,
  pauseMenuOpen,
}: HabitRowProps) {
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showTimeLogger, setShowTimeLogger] = useState(false);
  const [customMinutesInput, setCustomMinutesInput] = useState("");
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const isArchived = !!habit.archivedAt;
  const currentCheckin = habit.checkins.find((c) => c.date === date);
  const isChecked = !!currentCheckin?.completed;
  const savedNote = currentCheckin?.note?.trim() ?? "";
  const completedDays = new Set(
    habit.checkins.filter((c) => c.completed).map((c) => c.date),
  );
  const [desc, setDesc] = useState(habit.description || "");

  // 計算本日番茄數
  const todayPoms = currentCheckin?.pomodoros ?? 0;

  // 番茄單位時長：手動「+」每按一顆代表的分鐘數
  // = 該習慣「上次使用」的時長（pomodoroMinutes），未設定時預設 25（標準番茄）
  const unitMinutes = habit.pomodoroMinutes ?? 25;

  // 番茄進行中（含暫停）時鎖定手動增減，避免計時與手動記錄互相覆寫
  const isPomodoroBusy = pomodoroState === "running" || pomodoroState === "paused";
  const isManualCounterLocked = isPomodoroBusy || isArchived;

  // ── 雙維度時長：今日專注 + 歷史累計 ──────────────────────────────
  const todayMinutes = useMemo(() => {
    if (!currentCheckin) return 0;
    return currentCheckin.minutes ?? (currentCheckin.pomodoros ?? 0) * unitMinutes;
  }, [currentCheckin, unitMinutes]);
  const totalHistoryMinutes = useMemo(() => {
    return habit.checkins.reduce(
      (sum, c) => sum + (c.minutes ?? (c.pomodoros ?? 0) * (habit.pomodoroMinutes ?? 25)),
      0,
    );
  }, [habit.checkins, habit.pomodoroMinutes]);

  // ── 累積目標池：結餘 = 累計投入 − 累計目標 ────────────────────────
  // 恆以「今天」為終點（切換日曆日期不會讓結餘亂跳；跨日自動重算）
  const balanceInfo = useMemo(() => computeHabitBalance(habit, today), [habit, today]);
  const balance = balanceInfo?.balance ?? 0;

  // ── 上次記錄時間資訊 ──────────────────────────────────────────────
  const lastRecordedInfo = useMemo(
    () => getLastRecordedInfo(habit, date),
    [habit, date],
  );

  // 雙維度時長格式化：< 60 分顯示「X 分」；≥ 60 分顯示「H 小時 M 分 (共 X 分)」
  const formatDuration = (minutes: number) => {
    if (minutes <= 0) return "0 分";
    if (minutes < 60) return `${minutes} 分`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h} 小時${m > 0 ? ` ${m} 分` : ""} (共 ${minutes} 分)`;
  };

  // 選取的不是今天時，用日期前綴避免誤導
  const isToday = date === getLocalToday();
  const durationLabel = isToday
    ? "今日"
    : `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

  useEffect(() => {
    setDesc(habit.description || "");
  }, [habit.description]);

  // 復盤筆記草稿：外部資料變動時（例如換日、切換習慣）同步回來
  useEffect(() => {
    setNoteDraft(savedNote);
  }, [savedNote]);

  const heatmapColors = (dateStr: string) => {
    // 有每日目標 → 用「當日投入 ÷ 目標」比例色階（能看出哪些天靠後面的天補回來）
    const fill = getHeatmapFill(habit, dateStr);
    if (fill !== null) return fill;
    if (!completedDays.has(dateStr)) return "var(--surface-hover)";
    const checkin = habit.checkins.find((c) => c.date === dateStr);
    const poms = checkin?.pomodoros ?? 0;
    if (poms >= 3) return habit.color;
    if (poms === 2) return habit.color + "CC";
    if (poms === 1) return habit.color + "88";
    // 已打卡但無番茄：最淡
    return habit.color + "55";
  };

  return (
    <div className="card px-5 py-4" style={isArchived ? { opacity: 0.65 } : undefined}>
      <div className="flex items-start gap-4">
        <HabitCheckButton
          habit={habit}
          isArchived={isArchived}
          isChecked={isChecked}
          todayMinutes={todayMinutes}
          onCheckin={onCheckin}
        />

        <div className="flex-1 min-w-0">
          <HabitRowHeader
            habit={habit}
            isArchived={isArchived}
            desc={desc}
            onDescChange={setDesc}
            onDescCommit={() => {
              if (desc.trim() !== (habit.description || "")) {
                onUpdate({ description: desc.trim() });
              }
            }}
            onToggleHeatmap={() => setShowHeatmap((v) => !v)}
            onEdit={onEdit}
            onDelete={onDelete}
            onRestore={onRestore}
            onPause={onPause}
            pauseMenuOpen={pauseMenuOpen}
          />

          <HabitRowPomodoro
            habitTitle={habit.title}
            color={habit.color}
            unitMinutes={unitMinutes}
            todayPoms={todayPoms}
            isArchived={isArchived}
            isManualCounterLocked={isManualCounterLocked}
            pomodoroState={pomodoroState ?? "idle"}
            pomodoroSecondsLeft={pomodoroSecondsLeft}
            onStartPomodoro={onStartPomodoro}
            onSelectPomodoroDuration={onSelectPomodoroDuration}
            onPausePomodoro={onPausePomodoro}
            onResumePomodoro={onResumePomodoro}
            onStopPomodoro={onStopPomodoro}
            onIncrementPomodoro={onIncrementPomodoro}
            onDecrementPomodoro={onDecrementPomodoro}
          />

          <HabitRowStats
            durationLabel={durationLabel}
            todayMinutes={todayMinutes}
            totalHistoryMinutes={totalHistoryMinutes}
            formatDuration={formatDuration}
            lastRecordedInfo={lastRecordedInfo}
            balanceInfo={balanceInfo}
            balance={balance}
            isArchived={isArchived}
            savedNote={savedNote}
            showTimeLogger={showTimeLogger}
            showNoteEditor={showNoteEditor}
            onToggleTimeLogger={() => setShowTimeLogger((v) => !v)}
            onToggleNoteEditor={() => setShowNoteEditor((v) => !v)}
            onOpenTimeLogger={() => setShowTimeLogger(true)}
            canLogTime={!!onLogTime}
            canSaveNote={!!onSaveNote}
          />

          <HabitRowNotes
            show={showNoteEditor}
            isArchived={isArchived}
            noteDraft={noteDraft}
            savedNote={savedNote}
            onDraftChange={setNoteDraft}
            onSave={() => {
              onSaveNote?.(noteDraft.trim());
              setShowNoteEditor(false);
            }}
            onRevert={() => {
              setNoteDraft(savedNote);
              setShowNoteEditor(false);
            }}
            onClose={() => setShowNoteEditor(false)}
          />

          <HabitRowTimeLogger
            show={showTimeLogger}
            isArchived={isArchived}
            todayMinutes={todayMinutes}
            lastRecordedInfo={lastRecordedInfo}
            customMinutesInput={customMinutesInput}
            onCustomInputChange={setCustomMinutesInput}
            onLogTime={(mins) => {
              onLogTime?.(mins);
              setShowTimeLogger(false);
            }}
            onClose={() => setShowTimeLogger(false)}
          />

          <HabitRowHeatmap
            show={showHeatmap}
            habit={habit}
            balanceInfo={balanceInfo}
            completedDays={completedDays}
            heatmapColors={heatmapColors}
          />
        </div>
      </div>
    </div>
  );
}
