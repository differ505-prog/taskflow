"use client";

import { X } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { HABIT_COLORS, WEEKDAY_LABELS, type HabitFormData } from "./constants";

export interface HabitFormModalProps {
  form: HabitFormData;
  editingHabitId: string | null;
  onFormChange: (next: HabitFormData) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClose: () => void;
}

/**
 * HabitFormModal — 新增／編輯習慣表單
 */
export function HabitFormModal({
  form,
  editingHabitId,
  onFormChange,
  onSubmit,
  onCancel,
  onClose,
}: HabitFormModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="card p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
          {editingHabitId ? "編輯習慣" : "新增習慣"}
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)]"
          style={{ color: "var(--text-tertiary)" }}
          aria-label="關閉"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <input
        type="text"
        value={form.title}
        onChange={(e) => onFormChange({ ...form, title: e.target.value })}
        placeholder="習慣名稱，例如：每天運動 30 分鐘"
        className="input"
        autoFocus
      />

      {/* Frequency */}
      <div className="flex gap-2">
        {(["daily", "weekly"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFormChange({ ...form, frequency: f })}
            className="flex-1 py-2 rounded-xl text-[13px] font-medium transition-all"
            style={
              form.frequency === f
                ? { background: "var(--brand-tint)", color: "var(--brand)" }
                : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
            }
          >
            {f === "daily" ? "每日" : "每週"}
          </button>
        ))}
      </div>

      {/* Weekly day picker */}
      {form.frequency === "weekly" && (
        <div className="flex gap-2">
          {WEEKDAY_LABELS.map((label, i) => {
            const active = form.daysOfWeek.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onFormChange({
                    ...form,
                    daysOfWeek: active
                      ? form.daysOfWeek.filter((d) => d !== i)
                      : [...form.daysOfWeek, i],
                  });
                }}
                className="flex-1 py-2 rounded-xl text-[12px] font-medium transition-all"
                style={
                  active
                    ? { background: form.color, color: "white" }
                    : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Color */}
      <div className="flex gap-2 flex-wrap justify-center">
        {HABIT_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onFormChange({ ...form, color: c })}
            className="w-8 h-8 rounded-full transition-all"
            style={{
              background: c,
              transform: form.color === c ? "scale(1.15)" : "scale(1)",
              boxShadow:
                form.color === c ? `0 0 0 3px var(--surface), 0 0 0 5px ${c}` : "none",
            }}
            aria-label={`選擇顏色 ${c}`}
          />
        ))}
      </div>

      <HabitDailyTargetSection form={form} onFormChange={onFormChange} />

      <textarea
        value={form.description}
        onChange={(e) => onFormChange({ ...form, description: e.target.value })}
        placeholder="符合行為，例如：慢跑、游泳、健身（選填）"
        rows={2}
        className="input resize-none text-[13px]"
      />

      <div className="flex gap-3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          取消
        </Button>
        <Button type="button" onClick={onSubmit} disabled={!form.title.trim()}>
          {editingHabitId ? "儲存變更" : "建立習慣"}
        </Button>
      </div>
    </motion.div>
  );
}

interface HabitDailyTargetSectionProps {
  form: HabitFormData;
  onFormChange: (next: HabitFormData) => void;
}

/**
 * HabitDailyTargetSection — 每日目標投入（累積目標池）設定區
 */
function HabitDailyTargetSection({ form, onFormChange }: HabitDailyTargetSectionProps) {
  const setMinutes = (minutes: number) =>
    onFormChange({ ...form, dailyTargetMinutes: Math.min(720, Math.max(0, minutes)) });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
          每日目標投入
        </span>
        {form.dailyTargetMinutes >= 60 && (
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded-full"
            style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
          >
            ⚡{" "}
            {Math.floor(form.dailyTargetMinutes / 60)} 小時
            {form.dailyTargetMinutes % 60 > 0 ? ` ${form.dailyTargetMinutes % 60} 分鐘` : ""} / 天
          </span>
        )}
      </div>

      {/* 快速晶片：涵蓋深層專注時數（含 150 分鐘一鍵選取） */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setMinutes(0)}
          className="px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all"
          style={
            form.dailyTargetMinutes === 0
              ? { background: "var(--brand-tint)", color: "var(--brand)" }
              : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
          }
        >
          不設定
        </button>
        {([30, 60, 90, 120, 150] as const).map((mins) => (
          <button
            key={mins}
            type="button"
            onClick={() => setMinutes(mins)}
            className="px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all"
            style={
              form.dailyTargetMinutes === mins
                ? { background: "var(--brand-tint)", color: "var(--brand)" }
                : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
            }
          >
            {mins >= 60 ? `${mins / 60}h (${mins}分)` : `${mins} 分`}
          </button>
        ))}
      </div>

      {/* 自訂數字輸入 + 微調步進器 */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMinutes(form.dailyTargetMinutes - 15)}
          className="px-2 py-1 rounded-lg text-[11px] border bg-[var(--surface-hover)] hover:bg-[var(--hover-bg)]"
          style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}
          title="減少 15 分鐘"
        >
          -15分
        </button>
        <div className="relative flex items-center">
          <input
            type="number"
            min="1"
            max="720"
            value={form.dailyTargetMinutes > 0 ? form.dailyTargetMinutes : ""}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "") {
                setMinutes(0);
                return;
              }
              const n = parseInt(val, 10);
              if (Number.isFinite(n)) setMinutes(n);
            }}
            placeholder="自訂"
            className="w-24 px-2 py-1 pr-6 rounded-lg text-[12px] border bg-[var(--surface)] text-center outline-none focus:border-[var(--brand)] font-mono"
            style={{ color: "var(--text-primary)", borderColor: "var(--border)" }}
          />
          <span className="absolute right-2 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            分
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMinutes((form.dailyTargetMinutes || 0) + 15)}
          className="px-2 py-1 rounded-lg text-[11px] border bg-[var(--surface-hover)] hover:bg-[var(--hover-bg)]"
          style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}
          title="增加 15 分鐘"
        >
          +15分
        </button>
        <span className="text-[11px] ml-1" style={{ color: "var(--text-tertiary)" }}>
          上限 720 分 (12h)
        </span>
      </div>
      <p className="text-[11px] mt-1" style={{ color: "var(--text-tertiary)" }}>
        設定後，未補滿的天數可由之後多投入的分鐘數補回
      </p>
    </div>
  );
}
