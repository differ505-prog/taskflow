"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { useRhythmSettings, MAX_CUSTOM_TEMPLATES } from "@/hooks/useRhythmSettings";
import { buildTemplateFromList } from "@/lib/templates";
import type { Task, TaskList } from "@/lib/types";

/**
 * 將現有清單一鍵存為個人自訂模板（Sidebar / BottomNavigation 共用）
 */
export function useSaveListAsTemplate(onDone?: () => void) {
  const { settings, saveCustomTemplate } = useRhythmSettings();

  return useCallback(
    (list: TaskList, listTasks: Task[]) => {
      const existing = settings.customTemplates ?? [];
      if (existing.length >= MAX_CUSTOM_TEMPLATES) {
        toast.info(`目前已達 ${MAX_CUSTOM_TEMPLATES} 套模板上限，可先到設定整理舊模板`);
        onDone?.();
        return;
      }

      const tpl = buildTemplateFromList(list, listTasks);
      if (tpl.tasks.length === 0) {
        toast.info("這個清單還沒有任務，先加一件再存為模板");
        onDone?.();
        return;
      }

      saveCustomTemplate(tpl);
      onDone?.();
      toast.success(`已將「${list.name}」存為模板 ✓`, {
        description: `包含 ${tpl.tasks.length} 個任務，可於設定 → 節奏套用。`,
      });
    },
    [settings.customTemplates, saveCustomTemplate, onDone]
  );
}
