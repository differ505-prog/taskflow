/**
 * task-form/constants — 新增／編輯任務表單共用常數
 *
 * RECURRENCE_OPTIONS / WEEKDAY_LABELS / SELECT_ARROW 直接沿用 task-detail 模組的單一來源，
 * 避免兩處各寫一份造成漂移（jscpd 重複碼偵測也會因此歸零）。
 */
export {
  RECURRENCE_OPTIONS,
  WEEKDAY_LABELS,
  SELECT_ARROW,
  describeRecurrence,
} from "@/components/task-detail/constants";
