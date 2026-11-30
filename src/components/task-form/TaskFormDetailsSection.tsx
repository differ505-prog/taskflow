"use client";

import type { Attachment } from "@/lib/types";
import { ProtectedUploadButton } from "../ProtectedUploadButton";
import { deleteFile } from "@/lib/storageUpload";
import { logger } from "@/lib/logger";

export interface TaskFormDetailsSectionProps {
  description: string;
  onChangeDescription: (next: string) => void;
  attachments: Attachment[];
  onChangeAttachments: (updater: (prev: Attachment[]) => Attachment[]) => void;
  onDeleteAttachment?: (attachment: Attachment) => void;
}

/**
 * TaskFormDetailsSection — 任務描述與角色受保護附件上傳區塊
 */
export function TaskFormDetailsSection({
  description,
  onChangeDescription,
  attachments,
  onChangeAttachments,
  onDeleteAttachment,
}: TaskFormDetailsSectionProps) {
  return (
    <>
      {/* Description */}
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          描述
        </label>
        <textarea
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="任務描述（貼網址會自動變連結）"
          rows={3}
          className="input resize-none"
          style={{ minHeight: 80 }}
          maxLength={1000}
        />
      </div>

      {/* Attachments - Role Protected */}
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          附件
        </label>
        <ProtectedUploadButton
          existingAttachments={attachments}
          onRemoveAttachment={(attachment) => {
            onDeleteAttachment?.(attachment);
            if (attachment.storagePath) {
              deleteFile(attachment.storagePath).catch((err) => {
                logger
                  .ns("TaskForm")
                  .warn("Failed to delete attachment from storage", { error: err });
              });
            }
            onChangeAttachments((prev) => prev.filter((a) => a.id !== attachment.id));
          }}
          onFilesUploaded={(newAttachments) => {
            onChangeAttachments((prev) => [...prev, ...newAttachments]);
          }}
          buttonText="添加附件"
        />
      </div>
    </>
  );
}
