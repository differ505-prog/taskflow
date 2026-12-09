"use client";

import { useRef, useState, } from "react";
import { useAuth } from "@/lib/AuthContext";
import { Attachment } from "@/lib/types";
import { Upload, Lock, AlertCircle, CheckCircle2, X, Image, FileText, Loader2, Maximize2 } from "lucide-react";
import { toast } from "sonner";
import { uploadFile, formatFileSize, getFileIcon, isImageAttachment, UploadProgress } from "@/lib/storageUpload";
import { track } from "@/lib/analytics";
import { ImageLightboxModal, type LightboxImageItem } from "@/components/ImageLightboxModal";

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
  attachment?: Attachment;
  error?: string;
}

interface ProtectedUploadButtonProps {
  onFilesUploaded: (attachments: Attachment[]) => void;
  existingAttachments?: Attachment[];
  onRemoveAttachment?: (attachment: Attachment) => void;
  accept?: string;
  multiple?: boolean;
  className?: string;
  buttonText?: string;
  buttonIcon?: React.ReactNode;
  maxSizeMB?: number;
}

export function ProtectedUploadButton({
  onFilesUploaded,
  existingAttachments = [],
  onRemoveAttachment,
  accept = "image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip",
  multiple = true,
  className = "",
  buttonText = "添加附件",
  buttonIcon,
  maxSizeMB,
}: ProtectedUploadButtonProps) {
  const { user, isAdmin, isPro, isBeta, maxFileSizeMB } = useAuth();
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Free 用戶：完全不顯示上傳按鈕
  // 注意：後端 DB (0011 migration) 是最終真理，前端僅做 UX 層
  const hasUploadAccess = isAdmin || isPro || isBeta;
  const effectiveMaxSize = isAdmin ? Infinity : (maxSizeMB ?? maxFileSizeMB ?? 5) * 1024 * 1024;

  if (!hasUploadAccess) {
    return (
      <button
        type="button"
        onClick={() => track("painted_door_clicked", { feature: "cloud-attachments" })}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all hover:scale-[1.02] active:scale-[0.98] ${className}`}
        style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
        title="雲端檔案上傳 · PRO 專屬"
        aria-label="雲端檔案上傳（PRO 專屬）"
      >
        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{buttonIcon ? "雲端上傳" : "添加附件（PRO）"}</span>
      </button>
    );
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user?.uid) {
      setError("請先登入後再上傳附件");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    // 先讀取檔案、清空 input value，避免「同一檔案選第二次」不觸 onChange 的瀏覽器預設行為
    const files = Array.from(e.target.files || []);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    if (files.length === 0) return;

    setError(null);

    // 檢查檔案大小
    const effectiveLimitMB = maxSizeMB ?? maxFileSizeMB ?? 5;
    for (const file of files) {
      if (!isAdmin && file.size > effectiveMaxSize) {
        const msg = `「${file.name}」超過大小限制（最大 ${effectiveLimitMB}MB）`;
        setError(msg);
        toast.error(msg);
        return;
      }
    }

    // 初始化上傳項目
    const newItems: UploadItem[] = files.map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
      file,
      progress: 0,
      status: "pending",
    }));

    setUploads((prev) => [...prev, ...newItems]);
    setIsUploading(true);

    // 開始上傳
    const completedAttachments: Attachment[] = [];
    const failedMessages: string[] = [];

    for (const item of newItems) {
      // 更新狀態為上傳中
      setUploads((prev) =>
        prev.map((u) => (u.id === item.id ? { ...u, status: "uploading" } : u))
      );

      const result = await uploadFile(item.file, user.uid, (progress: UploadProgress) => {
        setUploads((prev) =>
          prev.map((u) => (u.id === item.id ? { ...u, progress: progress.progress } : u))
        );
      });

      if (result.success && result.attachment) {
        completedAttachments.push(result.attachment);
        setUploads((prev) => prev.filter((u) => u.id !== item.id));
      } else {
        const errMsg = result.error || "上傳失敗";
        failedMessages.push(`${item.file.name}：${errMsg}`);
        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id
              ? { ...u, status: "error", error: errMsg }
              : u
          )
        );
      }
    }

    setIsUploading(false);

    if (completedAttachments.length > 0) {
      onFilesUploaded(completedAttachments);
      toast.success(
        completedAttachments.length === 1
          ? `已上傳「${completedAttachments[0].name}」`
          : `已上傳 ${completedAttachments.length} 個附件`
      );
    }

    if (failedMessages.length > 0) {
      toast.error(failedMessages[0]);
    }

    // 重置 input
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const existingIds = new Set(existingAttachments.map((a) => a.id));
  const allAttachments = [
    ...existingAttachments,
    ...uploads
      .filter((u) => u.status === "completed" && u.attachment && !existingIds.has(u.attachment.id))
      .map((u) => u.attachment!),
  ];

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Hidden File Input */}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileChange}
        className="hidden"
        disabled={isUploading}
      />

      {/* Upload Button */}
      <button
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
        className={`inline-flex items-center gap-2 rounded-xl text-[14px] font-medium transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${buttonIcon ? "p-2" : "px-4 py-2"}`}
        style={{
          background: isAdmin ? "var(--brand)" : "rgba(79,106,245,0.12)",
          color: isAdmin ? "white" : "#4F6AF5",
        }}
      >
        {isUploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : buttonIcon ? (
          buttonIcon
        ) : (
          <>
            <Upload className="w-4 h-4" />
            {buttonText}
          </>
        )}
      </button>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12px]"
          style={{ background: "var(--status-danger-tint)", color: "var(--status-danger)" }}>
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Upload Progress & Errors */}
      {uploads.filter((u) => u.status === "uploading" || u.status === "pending" || u.status === "error").length > 0 && (
        <div className="space-y-2">
          {uploads
            .filter((u) => u.status === "uploading" || u.status === "pending" || u.status === "error")
            .map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-2.5 rounded-xl"
                style={{
                  background: item.status === "error" ? "var(--status-danger-tint)" : "var(--surface-muted)",
                }}
              >
                {item.status === "error" ? (
                  <AlertCircle className="w-5 h-5 flex-shrink-0" style={{ color: "var(--status-danger)" }} />
                ) : item.file.type.startsWith("image/") ? (
                  <Image className="w-5 h-5 flex-shrink-0" style={{ color: "var(--text-tertiary)" }} />
                ) : (
                  <FileText className="w-5 h-5 flex-shrink-0" style={{ color: "var(--text-tertiary)" }} />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] truncate" style={{ color: "var(--text-primary)" }}>
                    {item.file.name}
                  </p>
                  {item.status === "error" ? (
                    <p className="text-[11px] mt-0.5 break-words" style={{ color: "var(--status-danger)" }}>
                      {item.error || "上傳失敗"}
                    </p>
                  ) : (
                    <div className="mt-1 h-1 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${item.progress}%`,
                          background: "var(--brand)",
                        }}
                      />
                    </div>
                  )}
                </div>
                {item.status === "error" ? (
                  <button
                    type="button"
                    onClick={() => removeUpload(item.id)}
                    className="p-1 rounded-lg hover:bg-black/5"
                    style={{ color: "var(--status-danger)" }}
                    aria-label="關閉錯誤提示"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="text-[11px] tabular-nums" style={{ color: "var(--text-tertiary)" }}>
                    {item.progress}%
                  </span>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Completed Attachments */}
      {allAttachments.length > 0 && (() => {
        const imageAttachments: LightboxImageItem[] = allAttachments
          .filter((a) => isImageAttachment(a))
          .map((a) => ({ id: a.id, name: a.name, url: a.url, size: a.size }));

        return (
          <>
            <div className="space-y-2">
              {allAttachments.map((attachment) => {
                const imgIdx = imageAttachments.findIndex((img) => img.id === attachment.id);
                return (
                  <AttachmentItem
                    key={attachment.id}
                    attachment={attachment}
                    onPreviewImage={
                      imgIdx !== -1 ? () => setLightboxIndex(imgIdx) : undefined
                    }
                    onRemove={
                      onRemoveAttachment
                        ? () => onRemoveAttachment(attachment)
                        : undefined
                    }
                  />
                );
              })}
            </div>
            <ImageLightboxModal
              images={imageAttachments}
              initialIndex={lightboxIndex ?? 0}
              open={lightboxIndex !== null}
              onClose={() => setLightboxIndex(null)}
            />
          </>
        );
      })()}
    </div>
  );
}

/**
 * 單個附件展示組件
 */
interface AttachmentItemProps {
  attachment: Attachment;
  onRemove?: () => void;
  onPreviewImage?: () => void;
  compact?: boolean;
}

export function AttachmentItem({ attachment, onRemove, onPreviewImage, compact = false }: AttachmentItemProps) {
  const isImage = isImageAttachment(attachment);

  if (compact) {
    // 緊湊模式：用於 TaskCard 預覽
    if (isImage) {
      return (
        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
          <img
            src={attachment.url}
            alt={attachment.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      );
    }
    return (
      <div
        className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: "var(--surface-muted)" }}
      >
        <span className="text-xl">{getFileIcon(attachment.mimeType)}</span>
      </div>
    );
  }

  const handleOpenPreview = () => {
    if (isImage && onPreviewImage) {
      onPreviewImage();
    } else {
      window.open(attachment.url, "_blank", "noopener,noreferrer");
    }
  };

  // 完整模式：點擊縮圖或列即可原地開燈箱看圖
  return (
    <div
      className="flex items-center gap-3 p-2.5 rounded-xl transition-colors group border"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      <button
        type="button"
        onClick={handleOpenPreview}
        className="flex items-center gap-3 flex-1 min-w-0 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
        title={isImage ? "點擊放大看圖" : "點擊開啟檔案"}
      >
        {/* 縮略圖或圖標 */}
        <div
          className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0"
          style={{ background: "var(--surface-muted)" }}
        >
          {isImage ? (
            <>
              <img
                src={attachment.url}
                alt={attachment.name}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect fill='%23e5e7eb' width='24' height='24'/%3E%3Ctext x='12' y='16' text-anchor='middle' font-size='8' fill='%239ca3af'%3E?%3C/text%3E%3C/svg%3E";
                }}
              />
              <span className="absolute right-0.5 bottom-0.5 w-4 h-4 rounded bg-black/55 text-white flex items-center justify-center">
                <Maximize2 className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-2xl">{getFileIcon(attachment.mimeType)}</span>
            </div>
          )}
        </div>

        {/* 文件資訊 */}
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-medium truncate" style={{ color: "var(--text-primary)" }}>
            {attachment.name}
          </p>
          <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            {formatFileSize(attachment.size)}
            {isImage ? " · 點擊放大" : ""}
          </p>
        </div>
      </button>

      {/* 移除按鈕（手機與桌面皆可見，避免 hover-only 找不到） */}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="p-2 rounded-lg opacity-70 hover:opacity-100 transition-opacity hover:bg-[var(--hover-danger)] flex-shrink-0"
          style={{ color: "var(--status-danger)" }}
          title="移除檔案"
          aria-label="移除檔案"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

/**
 * 顯示上傳權限狀態的徽章組件
 */
export function UploadPermissionBadge() {
  const { user, isAdmin, isBeta } = useAuth();

  if (!user) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px]"
        style={{ background: "rgba(107,114,128,0.1)", color: "var(--text-tertiary)" }}>
        <Lock className="w-3 h-3" />
        請先登入
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px]"
        style={{ background: "rgba(59,130,246,0.12)", color: "#3B82F6" }}>
        <CheckCircle2 className="w-3 h-3" />
        無限上傳
      </div>
    );
  }

  if (isBeta) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px]"
        style={{ background: "rgba(79,106,245,0.12)", color: "#4F6AF5" }}>
        <Upload className="w-3 h-3" />
        5MB 限制
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px]"
      style={{ background: "rgba(107,114,128,0.1)", color: "var(--text-tertiary)" }}>
      <Lock className="w-3 h-3" />
      上傳未開放
    </div>
  );
}
