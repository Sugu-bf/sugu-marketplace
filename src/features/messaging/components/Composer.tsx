"use client";

import { useState, useRef, useCallback, useEffect, type KeyboardEvent, type ChangeEvent } from "react";
import { Send, ImagePlus, X, Loader2 } from "@/components/icons";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useTypingIndicator } from "@/lib/messaging/hooks/useTypingIndicator";
import { isApiError } from "@/lib/api/errors";
import { useSendMessage, sendTyping } from "../hooks";
import { isAllowedMime } from "../security";
import { newClientMessageId, draftSignature } from "../client-message-id";
import type { MessagingTranslator } from "../contact-policy";

interface ComposerProps {
  conversationId: string;
  disabled?: boolean;
  /** Why nothing can be sent here; shown in place of the field's help. */
  disabledReason?: string | null;
}

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = ".jpeg,.jpg,.png,.gif,.webp,.pdf,.doc,.docx";

/** What the buyer is told about files that were not added, and why. */
function rejectedFilesText(reasons: Set<"size" | "type" | "count">, t: MessagingTranslator): string | null {
  if (reasons.size === 0) return null;
  const parts: string[] = [];
  if (reasons.has("type")) parts.push(t("composer.rejected.type"));
  if (reasons.has("size")) parts.push(t("composer.rejected.size"));
  if (reasons.has("count")) parts.push(t("composer.rejected.count", { max: MAX_FILES }));
  return t("composer.rejected.summary", { reasons: parts.join(", ") });
}

/** What the buyer is told when a send fails: the server's words for a refusal. */
function sendErrorText(error: unknown, t: MessagingTranslator): string {
  if (isApiError(error) && error.isClientError && error.message) return error.message;
  return t("composer.sendFailed");
}

/**
 * Composer — message input with file upload and send button.
 *
 * One draft per conversation: when the conversation changes, what was typed,
 * the files and the identifier of a pending send are all dropped, so nothing
 * written to one seller is sent in another conversation.
 */
export function Composer(props: ComposerProps) {
  return <ConversationComposer key={props.conversationId} {...props} />;
}

function ConversationComposer({ conversationId, disabled: disabledProp, disabledReason }: ComposerProps) {
  const t = useTranslations("messaging");
  const disabled = !!disabledProp || !!disabledReason;
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<string | null>(null);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // The identifier of the message being sent, kept until it has gone: the
  // same message sent again after a failure reuses it, so the server never
  // writes it twice. A changed text or file makes it another message.
  const draftRef = useRef<{ id: string; signature: string } | null>(null);

  const sendMutation = useSendMessage();

  const { notifyTyping } = useTypingIndicator(conversationId, sendTyping);

  // Auto-resize textarea
  const adjustHeight = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
  }, []);

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    notifyTyping();
    requestAnimationFrame(adjustHeight);
  };

  // Submit
  const handleSend = useCallback(async () => {
    if (disabled) return;
    const trimmed = text.trim();
    if (!trimmed && files.length === 0) return;
    if (sendMutation.isPending) return;

    const body = trimmed || " ";
    const signature = draftSignature(conversationId, body, files);
    if (!draftRef.current || draftRef.current.signature !== signature) {
      draftRef.current = { id: newClientMessageId(), signature };
    }

    sendMutation.mutate(
      {
        conversationId,
        body,
        attachments: files.length > 0 ? files : undefined,
        clientMessageId: draftRef.current.id,
      },
      {
        onSuccess: () => {
          draftRef.current = null;
          filePreviews.forEach((url) => {
            if (url) URL.revokeObjectURL(url);
          });
          setText("");
          setFiles([]);
          setFilePreviews([]);
          setRejectedFiles(null);
          if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
          }
        },
      }
    );
  }, [disabled, text, files, filePreviews, conversationId, sendMutation]);

  // Enter to send, Shift+Enter for newline
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // File selection
  const handleFileSelect = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files;
      if (!selected) return;

      // A file left out is said, with why: never dropped without a word.
      const validFiles: File[] = [];
      const reasons = new Set<"size" | "type" | "count">();
      for (const file of Array.from(selected)) {
        if (!isAllowedMime(file)) reasons.add("type");
        else if (file.size > MAX_FILE_SIZE) reasons.add("size");
        else if (files.length + validFiles.length >= MAX_FILES) reasons.add("count");
        else validFiles.push(file);
      }
      setRejectedFiles(rejectedFilesText(reasons, t));

      const newFiles = [...files, ...validFiles];
      setFiles(newFiles);

      // Generate previews for images
      const newPreviews = [...filePreviews];
      for (const file of validFiles) {
        if (file.type.startsWith("image/")) {
          newPreviews.push(URL.createObjectURL(file));
        } else {
          newPreviews.push("");
        }
      }
      setFilePreviews(newPreviews);

      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [files, filePreviews, t]
  );

  const removeFile = useCallback(
    (index: number) => {
      const newFiles = files.filter((_, i) => i !== index);
      const removedPreview = filePreviews[index];
      if (removedPreview) URL.revokeObjectURL(removedPreview);
      const newPreviews = filePreviews.filter((_, i) => i !== index);
      setFiles(newFiles);
      setFilePreviews(newPreviews);
    },
    [files, filePreviews]
  );

  // Cleanup object URLs on unmount — use ref to avoid stale closure
  const previewsRef = useRef<string[]>([]);
  useEffect(() => {
    previewsRef.current = filePreviews;
  }, [filePreviews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const canSend = (text.trim().length > 0 || files.length > 0) && !sendMutation.isPending && !disabled;

  return (
    <div className="bg-white border-t border-border-light px-3 py-2.5">
      {/* File previews */}
      {files.length > 0 && (
        <div className="flex gap-2 mb-2 overflow-x-auto pb-1 scrollbar-hide">
          {files.map((file, index) => (
            <div key={index} className="relative flex-shrink-0 group">
              {filePreviews[index] ? (
                <img
                  src={filePreviews[index]}
                  alt={file.name}
                  className="w-14 h-14 rounded-lg object-cover border border-border-light"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg bg-muted border border-border-light flex items-center justify-center">
                  <span className="text-[9px] text-muted-foreground text-center px-0.5 truncate">
                    {file.name.split(".").pop()?.toUpperCase()}
                  </span>
                </div>
              )}
              <button
                onClick={() => removeFile(index)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-foreground text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label={t("composer.removeFile", { name: file.name })}
              >
                <X size={10} strokeWidth={3} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2">
        {/* File upload */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex-shrink-0 p-2 text-muted-foreground hover:text-primary transition-colors rounded-full hover:bg-primary-50"
          aria-label={t("composer.addImage")}
          disabled={disabled || files.length >= MAX_FILES}
        >
          <ImagePlus size={20} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Textarea */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={t("composer.placeholder")}
            rows={1}
            disabled={disabled}
            className={cn(
              "w-full resize-none rounded-2xl border border-border bg-muted/30 px-4 py-2.5",
              "text-sm text-foreground placeholder:text-muted-foreground",
              "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40",
              "transition-all duration-200 max-h-[120px]",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          />
        </div>

        {/* Send button */}
        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend || disabled}
          className={cn(
            "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200",
            canSend
              ? "bg-primary text-white hover:bg-primary-dark shadow-md shadow-primary/20 active:scale-95"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          )}
          aria-label={t("composer.send")}
        >
          {sendMutation.isPending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
        </button>
      </div>

      {/* Why nothing can be sent here */}
      {disabledReason && (
        <p className="mt-1.5 px-1 text-xs text-muted-foreground">{disabledReason}</p>
      )}

      {/* Files that were not added, and why */}
      {rejectedFiles && (
        <p role="status" className="mt-1.5 px-1 text-xs text-error">{rejectedFiles}</p>
      )}

      {/* A send that failed: the text and files stay, sending again is safe */}
      {sendMutation.isError && (
        <p role="alert" className="mt-1.5 px-1 text-xs text-error">
          {sendErrorText(sendMutation.error, t)}
        </p>
      )}
    </div>
  );
}
