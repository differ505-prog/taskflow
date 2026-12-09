"use client";

import { useCallback, useEffect, useState } from "react";
import { useSensors, useSensor } from "@dnd-kit/core";
import {
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, arrayMove } from "@dnd-kit/sortable";
import type { Task } from "@/lib/types";
import { haptic } from "@/lib/haptics";
import { useFlowTimerContext } from "@/lib/ZenFlowContext";

export interface UseAppShellTaskControlsArgs {
  activeTasks: Task[];
  reorderTasks: (tasks: Task[]) => void;
  routeUpdateTask: (taskId: string, updates: Partial<Task>) => void;
}

/**
 * useAppShellTaskControls — 應用外殼的拖曳排序與就地番茄鐘控制
 *
 * - 手機版直接 disable sortable（Bug C #014：iOS PWA 觸控事件路由衝突）
 * - 番茄鐘以 useFlowTimerContext 為單一計時真相源
 */
export function useAppShellTaskControls({
  activeTasks,
  reorderTasks,
  routeUpdateTask,
}: UseAppShellTaskControlsArgs) {
  const flowTimer = useFlowTimerContext();

  // Bug C #014 第 4 輪:手機 PWA 環境下,即便 sensors 已改 MouseSensor+TouchSensor,
  // dnd-kit SortableContext 仍可能干擾 touch event 路由(尤其 iOS PWA 在 background
  // freeze 解除後 React state stale 期間)。
  // 解法:手機版直接 disable sortable(也不掛 SortableContext),治標但可靠;
  // 桌面版維持 sortable 完整功能。
  const [isMobile, setIsMobile] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // MouseSensor + TouchSensor(取代 PointerSensor)
  // 原因:PointerSensor 在 iOS Safari 上已知限制 — touchmove 期間無法可靠 preventDefault,
  // 導致 sortable item 抓走所有 touch event,內層 scroll container 收不到向上 pan,
  // 出現「向下滑正常、向上滑只看到頁面 rubber band」的症狀(Bug C #014 第 3 輪 root cause)
  // TouchSensor + delay: 250ms + tolerance: 8px:scroll 可立即開始,
  // hold 250ms 才進入拖曳意圖,避免誤觸。
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveDragId(null);
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIdx = activeTasks.findIndex((t) => t.id === active.id);
      const newIdx = activeTasks.findIndex((t) => t.id === over.id);
      if (oldIdx === -1 || newIdx === -1) return;
      const reordered = arrayMove(activeTasks, oldIdx, newIdx);
      reorderTasks(reordered);
    },
    [activeTasks, reorderTasks],
  );

  const activeDragTask = activeDragId
    ? (activeTasks.find((t) => t.id === activeDragId) ?? null)
    : null;

  /** 開始某任務的番茄鐘，並記住該任務使用的分鐘數 */
  const handleStartTaskPomodoro = useCallback(
    (taskId: string, minutes: number) => {
      flowTimer.start({ type: "focus", taskId, customMinutes: minutes });
      routeUpdateTask(taskId, { pomodoroMinutes: minutes });
      haptic("selection");
    },
    [flowTimer, routeUpdateTask],
  );

  const handlePauseTaskPomodoro = useCallback(() => {
    flowTimer.pause();
  }, [flowTimer]);

  const handleResumeTaskPomodoro = useCallback(() => {
    flowTimer.resume();
  }, [flowTimer]);

  const handleStopTaskPomodoro = useCallback(() => {
    flowTimer.reset({ type: "focus" });
  }, [flowTimer]);

  /** 依計時器快照推導某任務的番茄膠囊狀態 */
  const getTaskPomodoroState = useCallback(
    (taskId: string): "idle" | "running" | "paused" | "busy-other" => {
      const { phase, boundTaskId, pausedTarget } = flowTimer.snapshot;
      if (phase === "running" && boundTaskId === taskId) return "running";
      if (
        phase === "paused" &&
        pausedTarget?.kind === "task" &&
        pausedTarget.id === taskId
      ) {
        return "paused";
      }
      if (phase === "running" || phase === "paused") return "busy-other";
      return "idle";
    },
    [flowTimer.snapshot],
  );

  return {
    isMobile,
    setIsMobile,
    sensors,
    handleDragStart,
    handleDragEnd,
    activeDragTask,
    flowTimer,
    handleStartTaskPomodoro,
    handlePauseTaskPomodoro,
    handleResumeTaskPomodoro,
    handleStopTaskPomodoro,
    getTaskPomodoroState,
  };
}
