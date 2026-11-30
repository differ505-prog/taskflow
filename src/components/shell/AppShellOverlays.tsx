"use client";

import { Plus } from "lucide-react";
import type { Task } from "@/lib/types";
import { TaskForm } from "../TaskForm";
import { BatchActionBar } from "./BatchActionBar";

export interface AppShellOverlaysProps {
  isFormOpen: boolean;
  onCloseForm: () => void;
  onSubmitForm: (data: Parameters<typeof TaskForm>[0]["onSubmit"] extends (arg: infer A) => void ? A : never) => void;
  editingTask: Task | null;
  currentListId?: string;
  currentView: string;
  formInitialStatus: "todo" | "in-progress";
  currentSharedListId?: string;
  selectedTaskId: string | null;
  onOpenNewMobileTask: () => void;
  batchMode: boolean;
  selectedCount: number;
  onExitBatchMode: () => void;
  onBatchComplete: () => void;
  onBatchDelete: () => void;
}

/**
 * AppShellOverlays — 任務新增／編輯 Modal、行動版 FAB 與批次動作列
 */
export function AppShellOverlays({
  isFormOpen,
  onCloseForm,
  onSubmitForm,
  editingTask,
  currentListId,
  currentView,
  formInitialStatus,
  currentSharedListId,
  selectedTaskId,
  onOpenNewMobileTask,
  batchMode,
  selectedCount,
  onExitBatchMode,
  onBatchComplete,
  onBatchDelete,
}: AppShellOverlaysProps) {
  return (
    <>
      <TaskForm
        isOpen={isFormOpen}
        onClose={onCloseForm}
        onSubmit={onSubmitForm}
        initialData={editingTask}
        currentListId={currentListId}
        currentView={currentView}
        initialStatus={formInitialStatus}
      />

      {!currentSharedListId && !selectedTaskId && (
        <button
          type="button"
          className={`md:hidden ${currentView === "inbox" ? "fab-zen" : "fab"}`}
          onClick={onOpenNewMobileTask}
          aria-label="新增任務"
          style={{ animation: "fab-pop 300ms cubic-bezier(0.34,1.56,0.64,1)" }}
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>
      )}

      <BatchActionBar
        batchMode={batchMode}
        selectedCount={selectedCount}
        onExitBatchMode={onExitBatchMode}
        onBatchComplete={onBatchComplete}
        onBatchDelete={onBatchDelete}
      />
    </>
  );
}
