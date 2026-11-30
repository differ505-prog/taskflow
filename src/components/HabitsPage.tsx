"use client";

import { useState, useMemo, useEffect } from "react";
import { useApp } from "@/lib/AppContext";
import { Habit } from "@/lib/types";
import { AnimatePresence, motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useConfirm } from "@/hooks/useConfirm";
import { useRhythmSettings } from "@/hooks/useRhythmSettings";
import { getLocalToday } from "@/lib/dateUtils";
import { getCheckinMinutes, getLastRecordedInfo } from "@/lib/habitBalance";
import { isItemPausedByPlan } from "@/lib/sourcePlan";
import { playTaskDoneSound } from "@/lib/confetti";
import { CompoundExperimentPickerModal } from "@/components/CompoundExperimentPickerModal";
import { HabitCalendar } from "./habits/HabitCalendar";
import { HabitRow } from "./habits/HabitRow";
import { HabitFormModal } from "./habits/HabitFormModal";
import { HabitsHeader } from "./habits/HabitsHeader";
import { HabitPauseMenu } from "./habits/HabitPauseMenu";
import { PausedHabitsSection } from "./habits/PausedHabitsSection";
import { useHabitPageActions } from "./habits/useHabitPageActions";

export function HabitsPage() {
  const {
    habits,
    addHabit,
    updateHabit,
    checkinHabit,
    uncheckHabit,
    archiveHabit,
    unarchiveHabit,
    incrementHabitPomodoro,
    decrementHabitPomodoro,
    logHabitTime,
  } = useApp();
  const confirm = useConfirm();
  const { settings: rhythmSettings } = useRhythmSettings();
  const [today, setToday] = useState<string>(getLocalToday);
  const [selectedDate, setSelectedDate] = useState<string>(getLocalToday);
  const [showArchived, setShowArchived] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  // ── 跨日自動換日監聽（分頁醒來、定時檢查、窗口焦點）──────────────
  useEffect(() => {
    const checkDateRollover = () => {
      const nowToday = getLocalToday();
      setToday((prevToday) => {
        if (nowToday !== prevToday) {
          // 若原本選取的是舊的「今天」，自動換日推進到新的「今天」
          setSelectedDate((prevSelected) =>
            prevSelected === prevToday ? nowToday : prevSelected,
          );
          return nowToday;
        }
        return prevToday;
      });
    };

    // 每 30 秒定期檢查、視窗 focus 時檢查、分頁 visibilitychange 時檢查
    const timer = setInterval(checkDateRollover, 30_000);
    window.addEventListener("focus", checkDateRollover);
    document.addEventListener("visibilitychange", checkDateRollover);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", checkDateRollover);
      document.removeEventListener("visibilitychange", checkDateRollover);
    };
  }, []);

  const actions = useHabitPageActions({
    habits,
    today,
    selectedDate,
    addHabit,
    updateHabit,
    checkinHabit,
    incrementHabitPomodoro,
    decrementHabitPomodoro,
    logHabitTime,
  });

  // Esc 關閉展開中的休眠選單（鍵盤無障礙）
  useEffect(() => {
    if (!actions.pauseMenuHabitId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") actions.closePauseMenu();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [actions.pauseMenuHabitId, actions]);

  // ── 習慣分組：活躍 / 休眠中 / 已封存 ─────────────────────────
  // 休眠中 = 未封存 且（所屬方案休眠中 或 單一習慣預約休眠中）
  const notArchivedHabits = habits.filter((h) => !h.archivedAt);
  const archivedHabits = habits.filter((h) => !!h.archivedAt);

  const { activeHabits, pausedHabits } = useMemo(() => {
    const active: Habit[] = [];
    const paused: Habit[] = [];
    for (const h of notArchivedHabits) {
      const planPaused = isItemPausedByPlan(h, rhythmSettings.pausedPlans, today);
      const habitPaused = !!actions.getActivePauseUntil(h, today);
      if (planPaused || habitPaused) paused.push(h);
      else active.push(h);
    }
    return { activeHabits: active, pausedHabits: paused };
  }, [notArchivedHabits, rhythmSettings.pausedPlans, today, actions]);

  const selectedDateDone = activeHabits.filter((h) =>
    h.checkins.some((c) => c.date === selectedDate && c.completed),
  ).length;
  const displayHabits = showArchived ? archivedHabits : activeHabits;

  // 計算「今日總番茄時長（分鐘）」= 優先使用實際登記的 minutes，無則退回 pomodoros × pomodoroMinutes
  const totalTodayMinutes = useMemo(() => {
    return activeHabits.reduce((sum, h) => {
      const entry = h.checkins.find((c) => c.date === selectedDate);
      return sum + getCheckinMinutes(entry, h.pomodoroMinutes ?? 25);
    }, 0);
  }, [activeHabits, selectedDate]);

  const totalTodayPomodoros = useMemo(() => {
    return activeHabits.reduce((sum, h) => {
      const entry = h.checkins.find((c) => c.date === selectedDate);
      return sum + (entry?.pomodoros ?? 0);
    }, 0);
  }, [activeHabits, selectedDate]);

  // 全體習慣在選取日期的最近一次記錄
  const latestTodayRecord = useMemo(() => {
    let latestIso: string | null = null;
    for (const h of activeHabits) {
      const info = getLastRecordedInfo(h, selectedDate);
      if (info && info.isTargetDate && info.isoString) {
        if (!latestIso || info.isoString > latestIso) {
          latestIso = info.isoString;
        }
      }
    }
    if (!latestIso) return null;
    const d = new Date(latestIso);
    if (isNaN(d.getTime())) return null;
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const diffMs = Math.max(0, Date.now() - d.getTime());
    const diffMins = Math.floor(diffMs / 60000);
    const rel =
      diffMins < 1
        ? "剛剛"
        : diffMins < 60
          ? `${diffMins} 分鐘前`
          : `${Math.floor(diffMins / 60)} 小時前`;
    return { timeStr: `${hh}:${mm}`, rel };
  }, [activeHabits, selectedDate]);

  return (
    <div
      className="max-w-2xl mx-auto p-6 space-y-5 overflow-y-auto overscroll-contain pb-[calc(60px+env(safe-area-inset-bottom,0px)+12px)]"
      style={{ minHeight: 0 }}
    >
      <HabitsHeader
        today={today}
        selectedDate={selectedDate}
        totalTodayMinutes={totalTodayMinutes}
        totalTodayPomodoros={totalTodayPomodoros}
        selectedDateDone={selectedDateDone}
        activeHabitCount={activeHabits.length}
        archivedCount={archivedHabits.length}
        showArchived={showArchived}
        showCalendar={showCalendar}
        latestTodayRecord={latestTodayRecord}
        onSelectToday={() => setSelectedDate(today)}
        onToggleArchived={() => setShowArchived((v) => !v)}
        onToggleCalendar={() => setShowCalendar((v) => !v)}
        onOpenCompoundPicker={() => actions.setShowCompoundPicker(true)}
        onOpenForm={() => actions.setShowForm(true)}
      />

      {/* 複利實驗挑選器 */}
      <CompoundExperimentPickerModal
        open={actions.showCompoundPicker}
        habits={habits}
        onStart={actions.handleStartCompoundExperiment}
        onClose={() => actions.setShowCompoundPicker(false)}
      />

      {/* Habit form */}
      <AnimatePresence>
        {actions.showForm && (
          <HabitFormModal
            form={actions.form}
            editingHabitId={actions.editingHabitId}
            onFormChange={actions.setForm}
            onSubmit={actions.handleSubmit}
            onCancel={actions.cancelEdit}
            onClose={() => actions.setShowForm(false)}
          />
        )}
      </AnimatePresence>

      {/* Calendar view */}
      {showCalendar && !showArchived && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
          <HabitCalendar
            habits={habits}
            activeHabits={activeHabits}
            checkinHabit={checkinHabit}
            uncheckHabit={uncheckHabit}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
        </motion.div>
      )}

      {/* Habits list */}
      {displayHabits.length === 0 && !actions.showForm ? (
        <div className="card px-6 py-16 text-center">
          <Heart
            className="w-10 h-10 mx-auto mb-3 opacity-20"
            style={{ color: "var(--text-tertiary)" }}
          />
          <p className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            {showArchived ? "沒有封存的習慣" : "還沒有習慣"}
          </p>
          <p className="text-[12px] mt-1" style={{ color: "var(--text-tertiary)" }}>
            {showArchived
              ? "封存的習慣會保留所有打卡紀錄"
              : "點擊上方「新增習慣」開始追蹤你的第一個習慣"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {displayHabits.map((habit) => (
              <motion.div
                key={habit.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
              >
                <HabitRow
                  habit={habit}
                  date={selectedDate}
                  today={today}
                  onCheckin={() => {
                    const isDone = habit.checkins.some(
                      (c) => c.date === selectedDate && c.completed,
                    );
                    if (isDone) {
                      uncheckHabit(habit.id, selectedDate);
                    } else {
                      try {
                        playTaskDoneSound();
                      } catch {}
                      checkinHabit(habit.id, selectedDate);
                    }
                  }}
                  onDelete={async () => {
                    const ok = await confirm({
                      intent: "defer",
                      title: `封存習慣「${habit.title}」`,
                      message:
                        "此習慣將從主列表移除,但 streak、checkins 紀錄仍會保留,可在「查看封存」中還原。",
                      impactDetail: `${habit.checkins.filter((c) => c.completed).length} 次打卡紀錄將保留`,
                      tone: "warning",
                    });
                    if (ok) archiveHabit(habit.id);
                  }}
                  onUpdate={(updates) => updateHabit(habit.id, updates)}
                  onRestore={showArchived ? () => unarchiveHabit(habit.id) : undefined}
                  onEdit={() => actions.openEditForm(habit)}
                  pomodoroState={actions.getHabitPomodoroState(habit.id)}
                  pomodoroSecondsLeft={actions.flowTimer.secondsLeft}
                  onStartPomodoro={(mins) => actions.handleStartPomodoro(habit.id, mins)}
                  onSelectPomodoroDuration={(mins) =>
                    actions.handleSelectPomodoroDuration(habit.id, mins)
                  }
                  onPausePomodoro={actions.handlePausePomodoro}
                  onResumePomodoro={actions.handleResumePomodoro}
                  onStopPomodoro={actions.handleStopPomodoro}
                  onIncrementPomodoro={() => actions.handleIncrementPomodoro(habit.id)}
                  onDecrementPomodoro={() => actions.handleDecrementPomodoro(habit.id)}
                  onLogTime={(mins) => actions.handleLogTime(habit.id, mins)}
                  onSaveNote={(note) => actions.handleSaveNote(habit.id, note)}
                  onPause={() => actions.togglePauseMenu(habit.id)}
                  pauseMenuOpen={actions.pauseMenuHabitId === habit.id}
                />
                {actions.pauseMenuHabitId === habit.id && (
                  <HabitPauseMenu
                    habit={habit}
                    tomorrowStr={actions.tomorrowStr}
                    customResumeDate={actions.customResumeDate}
                    onCustomResumeDateChange={actions.setCustomResumeDate}
                    onPauseWeeks={(weeks) =>
                      actions.handlePauseHabit(habit, actions.getWeeksLater(weeks))
                    }
                    onPauseUntilMonthEnd={() =>
                      actions.handlePauseHabit(habit, actions.getMonthEnd())
                    }
                    onConfirmCustom={() =>
                      actions.handlePauseHabit(habit, actions.customResumeDate)
                    }
                    onCancel={actions.closePauseMenu}
                  />
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* 休眠中（溫柔折疊區） */}
      {!showArchived && (
        <PausedHabitsSection
          pausedHabits={pausedHabits}
          today={today}
          showPausedSection={actions.showPausedSection}
          isPlanPaused={(h) => isItemPausedByPlan(h, rhythmSettings.pausedPlans, today)}
          getPauseUntil={(h) => actions.getActivePauseUntil(h, today)}
          onToggleSection={() => actions.setShowPausedSection((v) => !v)}
          onEarlyResume={actions.handleEarlyResume}
        />
      )}
    </div>
  );
}
