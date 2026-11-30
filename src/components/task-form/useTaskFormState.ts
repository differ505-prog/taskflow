"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Attachment, Priority, Task, TaskStatus } from "@/lib/types";
import { getTagColors, getOrphanTags } from "@/lib/storage";
import { parseNaturalLanguage } from "@/lib/nlp";
import type { ParsedPreview } from "@/components/NlpPreviewChip";

export interface UseTaskFormStateArgs {
  isOpen: boolean;
  initialData: Task | null | undefined;
  currentListId?: string;
  currentView?: string;
  initialStatus?: TaskStatus;
  initialPriority?: Priority;
  getTagCounts: () => Record<string, number>;
}

export interface TaskFormState {
  /* 標題 / 描述 */
  title: string;
  setTitle: (v: string) => void;
  titleRef: React.RefObject<HTMLInputElement | null>;
  description: string;
  setDescription: (v: string) => void;
  /* 優先級 / 狀態 */
  priority: Priority;
  setPriority: (v: Priority) => void;
  status: TaskStatus;
  setStatus: (v: TaskStatus) => void;
  /* 日期 / 時間 */
  startDate: string;
  setStartDate: (v: string) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  dueTime: string;
  setDueTime: (v: string) => void;
  /* 產出目標 / 時長 */
  outputTargetCount: string;
  setOutputTargetCount: (v: string) => void;
  outputTargetUnit: string;
  setOutputTargetUnit: (v: string) => void;
  durationMinutes: string;
  setDurationMinutes: (v: string) => void;
  /* 清單 */
  listId: string | undefined;
  setListId: (v: string | undefined) => void;
  /* 標籤 */
  tagInput: string;
  setTagInput: (v: string) => void;
  tags: string[];
  setTags: (v: string[]) => void;
  tagColors: Record<string, string>;
  showSuggestions: boolean;
  setShowSuggestions: (v: boolean) => void;
  suggestions: string[];
  highlightedIndex: number;
  setHighlightedIndex: React.Dispatch<React.SetStateAction<number>>;
  errors: { title?: string };
  setErrors: (v: { title?: string }) => void;
  /* 重複規則 */
  recurrenceType: string;
  setRecurrenceType: (v: string) => void;
  recurrenceInterval: number;
  setRecurrenceInterval: (v: number) => void;
  recurrenceDaysOfWeek: number[];
  setRecurrenceDaysOfWeek: (v: number[]) => void;
  recurrenceDayOfMonth: number | undefined;
  setRecurrenceDayOfMonth: (v: number | undefined) => void;
  recurrenceWeekOfMonth: 1 | 2 | 3 | 4 | -1 | undefined;
  setRecurrenceWeekOfMonth: (v: 1 | 2 | 3 | 4 | -1 | undefined) => void;
  recurrenceWeekday: number | undefined;
  setRecurrenceWeekday: (v: number | undefined) => void;
  recurrenceEndDate: string;
  setRecurrenceEndDate: (v: string) => void;
  /* 子任務 */
  subTaskInputs: string[];
  setSubTaskInputs: (v: string[]) => void;
  subtaskInputRef: React.RefObject<HTMLInputElement | null>;
  subtaskInputValue: string;
  setSubtaskInputValue: (v: string) => void;
  /* 附件 */
  attachments: Attachment[];
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  /* NLP 預覽 */
  parsedPreview: ParsedPreview | null;
  previewDismissed: {
    dueDate: boolean;
    dueTime: boolean;
    priority: boolean;
    tags: boolean;
  };
  setPreviewDismissed: React.Dispatch<
    React.SetStateAction<{
      dueDate: boolean;
      dueTime: boolean;
      priority: boolean;
      tags: boolean;
    }>
  >;
  /* 語音 */
  isRecording: boolean;
  /* AI 粉碎預覽 Sheet */
  previewSheetOpen: boolean;
  setPreviewSheetOpen: (v: boolean) => void;
  /* handlers */
  updateTagSuggestions: (input: string) => void;
  addTag: () => void;
  selectSuggestion: (tag: string) => void;
  addSubTask: () => void;
  handleVoiceInput: () => void;
  formatRelativeDate: (iso: string) => string;
}

/**
 * useTaskFormState — 新增／編輯任務表單的所有欄位狀態與輸入行為
 *
 * 設計原則：
 * - 表單開啟時（isOpen 轉 true）才把 initialData 載入欄位，關閉時保留但不重置
 * - 編輯模式不跑 NLP 預覽（使用者已輸入完整標題，不需要自動覆寫提示）
 * - NLP 預覽採「只預覽不覆寫」：使用者手動改過的欄位不被反覆覆蓋
 */
export function useTaskFormState({
  isOpen,
  initialData,
  currentListId,
  currentView,
  initialStatus,
  initialPriority,
  getTagCounts,
}: UseTaskFormStateArgs): TaskFormState {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  // 預設「暫緩」＝第 4 象限（艾森豪矩陣：避免決策疲勞，新任務預設最低優先）
  const [priority, setPriority] = useState<Priority>(initialPriority ?? "none");
  const [status, setStatus] = useState<TaskStatus>(initialStatus ?? "todo");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [outputTargetCount, setOutputTargetCount] = useState("");
  const [outputTargetUnit, setOutputTargetUnit] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [listId, setListId] = useState<string | undefined>(undefined);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagColors, setTagColors] = useState<Record<string, string>>({});
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [errors, setErrors] = useState<{ title?: string }>({});
  const [recurrenceType, setRecurrenceType] = useState("none");
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [recurrenceDaysOfWeek, setRecurrenceDaysOfWeek] = useState<number[]>([]);
  const [recurrenceDayOfMonth, setRecurrenceDayOfMonth] = useState<number | undefined>(undefined);
  const [recurrenceWeekOfMonth, setRecurrenceWeekOfMonth] = useState<
    1 | 2 | 3 | 4 | -1 | undefined
  >(undefined);
  const [recurrenceWeekday, setRecurrenceWeekday] = useState<number | undefined>(undefined);
  const [recurrenceEndDate, setRecurrenceEndDate] = useState("");
  const [subTaskInputs, setSubTaskInputs] = useState<string[]>([]);
  const [subtaskInputValue, setSubtaskInputValue] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [previewSheetOpen, setPreviewSheetOpen] = useState(false);

  // A1 NLP 即時預覽
  const [parsedPreview, setParsedPreview] = useState<ParsedPreview | null>(null);
  const [previewDismissed, setPreviewDismissed] = useState({
    dueDate: false,
    dueTime: false,
    priority: false,
    tags: false,
  });
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const titleRef = useRef<HTMLInputElement>(null);
  const subtaskInputRef = useRef<HTMLInputElement>(null);

  // ── 表單開啟時載入資料 ─────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || "");
      setPriority(initialData.priority);
      setStatus(initialData.status);
      setDueDate(initialData.dueDate || "");
      setStartDate(initialData.startDate || "");
      setDueTime(initialData.dueTime || "");
      setOutputTargetCount(initialData.outputTarget ? String(initialData.outputTarget.count) : "");
      setOutputTargetUnit(initialData.outputTarget?.unit || "");
      setDurationMinutes(initialData.durationMinutes ? String(initialData.durationMinutes) : "");
      setListId(initialData.listId);
      setTags(initialData.tags);
      setSubTaskInputs(initialData.subTasks?.map((s) => s.title) || []);
      setRecurrenceType(initialData.recurrence?.pattern || "none");
      setRecurrenceInterval(initialData.recurrence?.interval || 1);
      setRecurrenceDaysOfWeek(initialData.recurrence?.daysOfWeek || []);
      setRecurrenceDayOfMonth(initialData.recurrence?.dayOfMonth);
      setRecurrenceWeekOfMonth(initialData.recurrence?.weekOfMonth);
      setRecurrenceWeekday(initialData.recurrence?.weekday);
      setRecurrenceEndDate(initialData.recurrence?.endDate || "");
      setAttachments(initialData.attachments || []);
    } else {
      setTitle("");
      setDescription("");
      setPriority(initialPriority ?? "none");
      setStatus(initialStatus ?? "todo");
      setDueDate(currentView === "today" ? new Date().toISOString().split("T")[0] : "");
      setStartDate("");
      setDueTime("");
      setListId(currentListId);
      setTags([]);
      setOutputTargetCount("");
      setOutputTargetUnit("");
      setDurationMinutes("");
      setSubTaskInputs([]);
      setRecurrenceType("none");
      setRecurrenceInterval(1);
      setRecurrenceDaysOfWeek([]);
      setRecurrenceDayOfMonth(undefined);
      setRecurrenceWeekOfMonth(undefined);
      setRecurrenceWeekday(undefined);
      setRecurrenceEndDate("");
      setAttachments([]);
      setTagColors(getTagColors());
    }
    setTagInput("");
    setSuggestions([]);
    setShowSuggestions(false);
    setHighlightedIndex(-1);
    setErrors({});
    setParsedPreview(null);
    setPreviewDismissed({ dueDate: false, dueTime: false, priority: false, tags: false });
    const t = setTimeout(() => titleRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, [
    isOpen,
    initialData,
    currentView,
    currentListId,
    initialStatus,
    initialPriority,
  ]);

  // ── A1 NLP 即時預覽 debounce ────────────────────────
  useEffect(() => {
    if (initialData) {
      setParsedPreview(null);
      return;
    }
    if (!title.trim()) {
      setParsedPreview(null);
      return;
    }
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      const p = parseNaturalLanguage(title);
      // 只在解析出實際欄位時設定，空解析不顯示 chip
      if (p.dueDate || p.dueTime || (p.priority && p.priority !== "delegate") || p.tags.length > 0) {
        setParsedPreview({
          dueDate: p.dueDate,
          dueTime: p.dueTime,
          priority: p.priority && p.priority !== "delegate" ? p.priority : undefined,
          tags: p.tags.length > 0 ? p.tags : undefined,
        });
        // 重置 dismissed（新解析結果出來，使用者重新選擇）
        setPreviewDismissed({ dueDate: false, dueTime: false, priority: false, tags: false });
      } else {
        setParsedPreview(null);
      }
    }, 200);
    return () => {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, [title, initialData]);

  // ── 語音輸入 ────────────────────────────────────────
  const handleVoiceInput = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "zh-TW";
    recognition.continuous = false;
    recognition.interimResults = false;

    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
      return;
    }

    setIsRecording(true);
    recognition.start();

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setTitle((prev) => prev + transcript);
      setIsRecording(false);
      titleRef.current?.focus();
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
  }, [isRecording]);

  // ── 標籤自動完成 ────────────────────────────────────
  const updateTagSuggestions = useCallback(
    (input: string) => {
      const trimmed = input.trim();
      const query = trimmed.startsWith("#")
        ? trimmed.slice(1).toLowerCase()
        : trimmed.toLowerCase();

      const counts = getTagCounts();
      const orphanTags = typeof window !== "undefined" ? getOrphanTags() : [];
      const allCandidates: { tag: string; count: number }[] = [
        ...Object.entries(counts)
          .filter(([tag]) => !tags.includes(tag))
          .map(([tag, count]) => ({ tag, count })),
        ...orphanTags.filter((t) => !tags.includes(t)).map((t) => ({ tag: t, count: 0 })),
      ];

      const filtered = query
        ? allCandidates.filter(({ tag }) => {
            const normalized = tag.startsWith("#") ? tag.slice(1) : tag;
            return normalized.toLowerCase().includes(query);
          })
        : allCandidates;

      // 排序：頻率高 > 頻率低；orphan tags (count=0) 排在後面
      filtered.sort((a, b) => {
        if (a.count !== b.count) return b.count - a.count;
        return a.tag.localeCompare(b.tag);
      });

      setSuggestions(filtered.map((f) => f.tag).slice(0, 6));
      setShowSuggestions(filtered.length > 0);
      setHighlightedIndex(-1);
    },
    [tags, getTagCounts],
  );

  const addTag = useCallback(() => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
    }
    setTagInput("");
    setShowSuggestions(false);
    setHighlightedIndex(-1);
  }, [tagInput, tags]);

  const selectSuggestion = useCallback(
    (tag: string) => {
      if (!tags.includes(tag)) {
        setTags([...tags, tag]);
      }
      setTagInput("");
      setSuggestions([]);
      setShowSuggestions(false);
      setHighlightedIndex(-1);
    },
    [tags],
  );

  // ── 子任務 ──────────────────────────────────────────
  const addSubTask = useCallback(() => {
    const t = subtaskInputValue.trim();
    if (!t) return;
    setSubTaskInputs([...subTaskInputs, t]);
    setSubtaskInputValue("");
    subtaskInputRef.current?.focus();
  }, [subtaskInputValue, subTaskInputs]);

  // ── 相對日期人話化 ──────────────────────────────────
  const formatRelativeDate = useCallback((iso: string): string => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(iso + "T00:00:00");
    const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
    if (diffDays === 0) return "今天";
    if (diffDays === 1) return "明天";
    if (diffDays === 2) return "後天";
    if (diffDays === 3) return "大後天";
    if (diffDays > 0 && diffDays <= 7) {
      const weekdays = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];
      return weekdays[target.getDay()];
    }
    const [m, d] = iso.split("-").map(Number);
    return `${m}/${d}`;
  }, []);

  return {
    title,
    setTitle,
    titleRef,
    description,
    setDescription,
    priority,
    setPriority,
    status,
    setStatus,
    startDate,
    setStartDate,
    dueDate,
    setDueDate,
    dueTime,
    setDueTime,
    outputTargetCount,
    setOutputTargetCount,
    outputTargetUnit,
    setOutputTargetUnit,
    durationMinutes,
    setDurationMinutes,
    listId,
    setListId,
    tagInput,
    setTagInput,
    tags,
    setTags,
    tagColors,
    showSuggestions,
    setShowSuggestions,
    suggestions,
    highlightedIndex,
    setHighlightedIndex,
    errors,
    setErrors,
    recurrenceType,
    setRecurrenceType,
    recurrenceInterval,
    setRecurrenceInterval,
    recurrenceDaysOfWeek,
    setRecurrenceDaysOfWeek,
    recurrenceDayOfMonth,
    setRecurrenceDayOfMonth,
    recurrenceWeekOfMonth,
    setRecurrenceWeekOfMonth,
    recurrenceWeekday,
    setRecurrenceWeekday,
    recurrenceEndDate,
    setRecurrenceEndDate,
    subTaskInputs,
    setSubTaskInputs,
    subtaskInputRef,
    subtaskInputValue,
    setSubtaskInputValue,
    attachments,
    setAttachments,
    parsedPreview,
    previewDismissed,
    setPreviewDismissed,
    isRecording,
    previewSheetOpen,
    setPreviewSheetOpen,
    updateTagSuggestions,
    addTag,
    selectSuggestion,
    addSubTask,
    handleVoiceInput,
    formatRelativeDate,
  };
}
