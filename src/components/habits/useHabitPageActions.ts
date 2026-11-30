"use client";

import { useCallback, useMemo, useState } from "react";
import type { Habit } from "@/lib/types";
import { getLocalToday, toLocalDateString } from "@/lib/dateUtils";
import { buildEarlyResumePeriods, getActivePauseUntil } from "@/lib/habitBalance";
import { useFlowTimerContext } from "@/lib/ZenFlowContext";
import { toast } from "sonner";
import {
  COMPOUND_PLAN,
  type CompoundHabitTemplate,
} from "@/lib/compoundHabitPlan";
import { EMPTY_HABIT_FORM, type HabitFormData } from "./constants";

export interface UseHabitPageActionsArgs {
  habits: Habit[];
  today: string;
  selectedDate: string;
  addHabit: (data: Omit<
    Habit,
    "id" | "createdAt" | "updatedAt" | "checkins" | "streak" | "longestStreak"
  >) => void;
  updateHabit: (id: string, updates: Partial<Habit>) => void;
  checkinHabit: (id: string, date: string, count?: number, note?: string) => void;
  incrementHabitPomodoro: (id: string, date: string) => void;
  decrementHabitPomodoro: (id: string, date: string) => void;
  logHabitTime: (id: string, date: string, minutes: number) => void;
}

/**
 * useHabitPageActions — 習慣頁的表單、番茄與休眠操作集中管理
 */
export function useHabitPageActions(args: UseHabitPageActionsArgs) {
  const {
    habits,
    today,
    selectedDate,
    updateHabit,
    checkinHabit,
    incrementHabitPomodoro,
    decrementHabitPomodoro,
    logHabitTime,
  } = args;

  const flowTimer = useFlowTimerContext();

  const [showForm, setShowForm] = useState(false);
  const [showCompoundPicker, setShowCompoundPicker] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [form, setForm] = useState<HabitFormData>(EMPTY_HABIT_FORM);

  // ── 單一習慣預約休眠 ────────────────────────────────────────
  const [pauseMenuHabitId, setPauseMenuHabitId] = useState<string | null>(null);
  const [customResumeDate, setCustomResumeDate] = useState("");
  const [showPausedSection, setShowPausedSection] = useState(false);

  /**
   * 番茄膠囊狀態映射
   * - running：本習慣正在計時
   * - paused：本習慣被暫停（可續跑）
   * - busy-other：其他項目正在計時（本列不可開跑）
   */
  const getHabitPomodoroState = useCallback(
    (habitId: string): "idle" | "running" | "paused" | "busy-other" => {
      const { phase, boundHabitId, pausedTarget } = flowTimer.snapshot;
      if (phase === "running" && boundHabitId === habitId) return "running";
      if (
        phase === "paused" &&
        pausedTarget?.kind === "habit" &&
        pausedTarget.id === habitId
      ) {
        return "paused";
      }
      if (phase === "running" || phase === "paused") return "busy-other";
      return "idle";
    },
    [flowTimer.snapshot],
  );

  const handleStartPomodoro = useCallback(
    (habitId: string, minutes: number) => {
      flowTimer.start({ type: "focus", habitId, customMinutes: minutes });
      // 更新習慣記住的時長
      updateHabit(habitId, { pomodoroMinutes: minutes });
    },
    [flowTimer, updateHabit],
  );

  /** 僅調整習慣記憶的番茄單位（不立即開跑） */
  const handleSelectPomodoroDuration = useCallback(
    (habitId: string, minutes: number) =>
      updateHabit(habitId, { pomodoroMinutes: minutes }),
    [updateHabit],
  );

  const handlePausePomodoro = useCallback(() => {
    flowTimer.pause();
  }, [flowTimer]);

  const handleResumePomodoro = useCallback(() => {
    flowTimer.resume();
  }, [flowTimer]);

  const handleStopPomodoro = useCallback(() => {
    flowTimer.reset({ type: "focus" });
  }, [flowTimer]);

  const handleIncrementPomodoro = useCallback(
    (habitId: string) => {
      incrementHabitPomodoro(habitId, selectedDate);
    },
    [incrementHabitPomodoro, selectedDate],
  );

  const handleDecrementPomodoro = useCallback(
    (habitId: string) => {
      decrementHabitPomodoro(habitId, selectedDate);
    },
    [decrementHabitPomodoro, selectedDate],
  );

  const handleLogTime = useCallback(
    (habitId: string, minutes: number) => {
      logHabitTime(habitId, selectedDate, minutes);
    },
    [logHabitTime, selectedDate],
  );

  /**
   * 儲存當日復盤筆記
   * - 若當天已打卡 → count = 0（只補 note，不重複加次數，也不觸發 uncheck）
   * - 若當天未打卡 → count = 1（順手完成打卡）
   */
  const handleSaveNote = useCallback(
    (habitId: string, note: string) => {
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) return;
      const isDone = habit.checkins.some(
        (c) => c.date === selectedDate && c.completed,
      );
      checkinHabit(habitId, selectedDate, isDone ? 0 : 1, note.trim());
      toast.success("復盤筆記已存下 ✓");
    },
    [habits, checkinHabit, selectedDate],
  );

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    // 編輯時保留原本的累計起算日（否則每次改目標都會把已累積的缺額抹掉）
    const oldHabit = editingHabitId
      ? habits.find((h) => h.id === editingHabitId)
      : undefined;
    const dailyTarget =
      form.dailyTargetMinutes > 0
        ? {
            minutes: form.dailyTargetMinutes,
            minutesSetAt: oldHabit?.dailyTarget?.minutesSetAt ?? getLocalToday(),
          }
        : undefined;
    if (editingHabitId) {
      updateHabit(editingHabitId, {
        title: form.title.trim(),
        description: form.description || undefined,
        frequency: form.frequency,
        color: form.color,
        daysOfWeek: form.frequency === "weekly" ? form.daysOfWeek : undefined,
        targetCount: form.targetCount,
        dailyTarget,
      });
      setEditingHabitId(null);
    } else {
      args.addHabit({
        title: form.title.trim(),
        description: form.description || undefined,
        frequency: form.frequency,
        color: form.color,
        daysOfWeek: form.frequency === "weekly" ? form.daysOfWeek : undefined,
        targetCount: form.targetCount,
        dailyTarget,
      });
    }
    setForm(EMPTY_HABIT_FORM);
    setShowForm(false);
  };

  /**
   * 開啟一個複利實驗
   * - 掛上 sourcePlan → 可於「設定 → 日常節奏」整套退場
   * - dailyTarget 以「本地今天」為累計起算日
   */
  const handleStartCompoundExperiment = useCallback(
    (template: CompoundHabitTemplate) => {
      args.addHabit({
        title: template.title,
        description: template.description,
        frequency: template.frequency,
        color: template.color,
        targetCount: 1,
        pomodoroMinutes: template.pomodoroMinutes,
        dailyTarget:
          template.dailyTargetMinutes > 0
            ? { minutes: template.dailyTargetMinutes, minutesSetAt: getLocalToday() }
            : undefined,
        sourcePlan: COMPOUND_PLAN,
      });
      setShowCompoundPicker(false);
      toast.success("已開啟單一實驗 ✓");
    },
    [args],
  );

  const openEditForm = (habit: Habit) => {
    setEditingHabitId(habit.id);
    setForm({
      title: habit.title,
      frequency: habit.frequency,
      color: habit.color,
      daysOfWeek: habit.daysOfWeek || [],
      targetCount: habit.targetCount,
      description: habit.description || "",
      dailyTargetMinutes: habit.dailyTarget?.minutes ?? 0,
    });
    setShowForm(true);
  };

  const cancelEdit = () => {
    setEditingHabitId(null);
    setForm(EMPTY_HABIT_FORM);
    setShowForm(false);
  };

  // ── 預約休眠：快捷日期 ──────────────────────────────────────
  /** 明天（喚醒日最小值：選今天等同沒休眠，屬無效日期） */
  const tomorrowStr = useMemo(() => {
    const d = new Date(`${today}T00:00:00`);
    d.setDate(d.getDate() + 1);
    return toLocalDateString(d);
  }, [today]);

  /** 取得「n 週後」的日期字串（半開區間：from=today, to=目標日，目標日自動醒來） */
  const getWeeksLater = (weeks: number): string => {
    const d = new Date(`${today}T00:00:00`);
    d.setDate(d.getDate() + weeks * 7);
    return toLocalDateString(d);
  };

  /** 取得「月底」的日期字串（下個月最後一天後一天＝下月 1 號自動醒來） */
  const getMonthEnd = (): string => {
    const d = new Date(`${today}T00:00:00`);
    d.setMonth(d.getMonth() + 1, 1);
    return toLocalDateString(d);
  };

  const handlePauseHabit = (habit: Habit, resumeDate: string) => {
    // 喚醒日必須晚於今天：選今天等同沒休眠（半開區間 [today, today) 為空）
    if (!resumeDate || resumeDate < tomorrowStr) return;
    const nextPeriods = [...(habit.pausedPeriods ?? []), { from: today, to: resumeDate }];
    updateHabit(habit.id, { pausedPeriods: nextPeriods });
    setPauseMenuHabitId(null);
    setCustomResumeDate("");
    toast.success(`「${habit.title}」會安靜地休息到 ${resumeDate}，那天自動醒來`);
  };

  const handleEarlyResume = (habit: Habit) => {
    const nextPeriods = buildEarlyResumePeriods(habit.pausedPeriods, today);
    updateHabit(habit.id, { pausedPeriods: nextPeriods });
    toast.success(`「${habit.title}」回來了`);
  };

  const closePauseMenu = useCallback(() => {
    setPauseMenuHabitId(null);
    setCustomResumeDate("");
  }, []);

  const togglePauseMenu = useCallback((habitId: string) => {
    setPauseMenuHabitId((prev) => (prev === habitId ? null : habitId));
    setCustomResumeDate("");
  }, []);

  return {
    flowTimer,
    form,
    setForm,
    showForm,
    setShowForm,
    showCompoundPicker,
    setShowCompoundPicker,
    editingHabitId,
    pauseMenuHabitId,
    customResumeDate,
    setCustomResumeDate,
    showPausedSection,
    setShowPausedSection,
    tomorrowStr,
    getHabitPomodoroState,
    handleStartPomodoro,
    handleSelectPomodoroDuration,
    handlePausePomodoro,
    handleResumePomodoro,
    handleStopPomodoro,
    handleIncrementPomodoro,
    handleDecrementPomodoro,
    handleLogTime,
    handleSaveNote,
    handleSubmit,
    handleStartCompoundExperiment,
    openEditForm,
    cancelEdit,
    getWeeksLater,
    getMonthEnd,
    handlePauseHabit,
    handleEarlyResume,
    closePauseMenu,
    togglePauseMenu,
    getActivePauseUntil,
  };
}
