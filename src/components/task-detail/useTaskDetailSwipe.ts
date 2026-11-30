"use client";

import { useCallback, useRef, useState } from "react";

export interface TaskDetailSwipe {
  swipeX: number;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: () => void;
}

/**
 * useTaskDetailSwipe — 詳情面板的原生左滑關閉手勢
 */
export function useTaskDetailSwipe(onClose?: () => void): TaskDetailSwipe {
  const [swipeX, setSwipeX] = useState(0);
  const touchStartX = useRef<number>(0);
  const touchCurrentX = useRef<number>(0);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchCurrentX.current = e.touches[0].clientX;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchCurrentX.current = e.touches[0].clientX;
    const diff = touchCurrentX.current - touchStartX.current;
    // Only allow left swipe (negative diff)
    if (diff < 0) {
      setSwipeX(diff);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    const diff = touchCurrentX.current - touchStartX.current;
    // Swipe left more than 80px to close
    if (diff < -80) {
      onClose?.();
    }
    setSwipeX(0);
  }, [onClose]);

  return { swipeX, handleTouchStart, handleTouchMove, handleTouchEnd };
}
