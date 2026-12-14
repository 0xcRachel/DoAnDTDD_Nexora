import { ArrowUp, Loader2, Paperclip, Pencil, Smile, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { EmojiPicker } from "~/components/EmojiPicker";
import { IconButton } from "~/components/Button";
import { Tooltip } from "~/components/Tooltip";
import type { Attachment, Message } from "~/lib/types";
import { cn, fileSize, uuid } from "~/lib/utils";

interface StagedAttachment {
  id: string;
  name: string;
  size: number;
  isImage: boolean;
  preview: string | null;
}

export interface ComposerSubmit {
  body: string;
  client_id: string;
  attachment_ids: string[];
}

/**
 * Message composer. It owns the text, the staged uploads and the typing signal,
 * and hands the route a single payload with a caller-generated `client_id` so
 * the optimistic bubble and the persisted row line up.
 */
export function Composer({
  disabled,
  placeholder = "Viết tin nhắn…",
  replyTo,
  editing,
  onCancelReply,
  onCancelEdit,
  onSubmit,
  onSubmitEdit,
  onUpload,
  onTyping,
  maxBytes = 20 * 1024 * 1024,
  className,
}: {
  disabled?: boolean;
  placeholder?: string;
  replyTo?: Message | null;
  editing?: Message | null;
  onCancelReply?: () => void;
  onCancelEdit?: () => void;
  onSubmit: (input: ComposerSubmit) => void | Promise<unknown>;
  onSubmitEdit?: (body: string) => void | Promise<unknown>;
  onUpload?: (file: File) => Promise<Attachment>;
  onTyping?: (isTyping: boolean) => void;
  maxBytes?: number;
  className?: string;
}) {
  const [body, setBody] = useState("");
  const [staged, setStaged] = useState<StagedAttachment[]>([]);
  const [uploading, setUploading] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const typingActive = useRef(false);
  const typingSentAt = useRef(0);
  const typingTimer = useRef<number | null>(null);
  const pendingSend = useRef<{ signature: string; id: string } | null>(null);

  const isEditing = Boolean(editing);

  useEffect(() => {
    if (!editing) return;
    setBody(editing.body ?? "");
    textareaRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (!replyTo || isEditing) return;
    textareaRef.current?.focus();
  }, [replyTo, isEditing]);

  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "0px";
    node.style.height = `${Math.min(node.scrollHeight, 160)}px`;
  }, [body]);

  // Stop advertising typing when the composer unmounts.
  useEffect(() => {
    return () => {
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
      if (typingActive.current) onTyping?.(false);
    };
  }, [onTyping]);

  function signalTyping(next: string) {
    if (!onTyping) return;
    const now = Date.now();

    if (next.length > 0) {
      if (!typingActive.current || now - typingSentAt.current > 2500) {
        typingActive.current = true;
        typingSentAt.current = now;
        onTyping(true);
      }
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
      typingTimer.current = window.setTimeout(() => {
        if (typingActive.current) {
          typingActive.current = false;
          onTyping(false);
        }
      }, 3200);
    } else if (typingActive.current) {
      typingActive.current = false;
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
      onTyping(false);
    }
  }

  function resetTyping() {
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    if (typingActive.current) {
      typingActive.current = false;
      onTyping?.(false);
    }
  }

  async function pickFiles(files: FileList | null) {
    if (!files || files.length === 0 || !onUpload) return;
    setError(null);

    for (const file of Array.from(files)) {
      if (file.size > maxBytes) {
        setError(`"${file.name}" vượt quá ${fileSize(maxBytes)}.`);
        continue;
      }

      setUploading((value) => value + 1);
      try {
        const attachment = await onUpload(file);
        setStaged((items) => [
          ...items,
          {
            id: attachment.id,
            name: attachment.original_name,
            size: attachment.size_bytes,
            isImage: attachment.is_image,
            preview: attachment.is_image ? (attachment.preview_url ?? attachment.url) : null,
          },
        ]);
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : "Tải tệp lên thất bại.");
      } finally {
        setUploading((value) => Math.max(0, value - 1));
      }
    }

    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit() {
    const text = body.trim();
    if (sending) return;

    if (isEditing) {
      if (!text || !onSubmitEdit) return;
      setSending(true);
      try {
        await onSubmitEdit(text);
        setBody("");
        onCancelEdit?.();
      } catch (submitError) {
        setError(submitError instanceof Error ? submitError.message : "Không lưu được thay đổi.");
      } finally {
        setSending(false);
      }
      return;
    }

    if (!text && staged.length === 0) return;
    if (uploading > 0) return;

    setSending(true);
    setError(null);
    const attachmentIds = staged.map((item) => item.id);
    const signature = JSON.stringify([text, replyTo?.id, attachmentIds]);
    if (pendingSend.current?.signature !== signature) pendingSend.current = { signature, id: uuid() };
    try {
      await onSubmit({ body: text, client_id: pendingSend.current.id, attachment_ids: attachmentIds });
      pendingSend.current = null;
      setBody("");
      setStaged([]);
      onCancelReply?.();
      resetTyping();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không gửi được tin nhắn.");
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }

  const canSend = isEditing
    ? body.trim().length > 0
    : (body.trim().length > 0 || staged.length > 0) && uploading === 0;

  return (
    <div
      className={cn(
        "border-t border-line bg-canvas px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-4",
        className,
      )}
    >
      <div className="mx-auto w-full max-w-page">
        {isEditing ? (
          <div className="mb-2 flex items-center gap-2 rounded border border-line bg-accent-soft px-3 py-1.5 text-meta font-medium text-accent">
            <Pencil className="h-3.5 w-3.5" />
            <span className="flex-1">Đang chỉnh sửa tin nhắn</span>
            <button
              type="button"
              onClick={() => {
                setBody("");
                onCancelEdit?.();
              }}
              aria-label="Huỷ chỉnh sửa"
              className="rounded-xs p-0.5 text-accent/70 transition-colors duration-140 hover:bg-accent/10 hover:text-accent"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : replyTo ? (
          <div className="mb-2 flex items-start gap-2 rounded border border-line bg-surface py-1.5 pl-2.5 pr-2 text-meta">
            <span aria-hidden="true" className="mt-0.5 h-[calc(100%-2px)] w-0.5 shrink-0 rounded-full bg-accent" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-accent">Đang trả lời</span>
              <span className="block truncate text-muted">
                {replyTo.body ?? (replyTo.type === "image" ? "Ảnh" : "Tệp đính kèm")}
              </span>
            </span>
            <button
              type="button"
              onClick={onCancelReply}
              aria-label="Huỷ trả lời"
              className="mt-0.5 rounded-xs p-0.5 text-muted transition-colors duration-140 hover:bg-elevated hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        {staged.length > 0 ? (
          <ul className="mb-2 flex flex-wrap gap-2">
            {staged.map((item) => (
              <li
                key={item.id}
                className="relative flex items-center gap-2 rounded border border-line bg-surface p-1.5 pr-7 text-meta shadow-control"
              >
                {item.preview ? (
                  <img src={item.preview} alt="" className="h-9 w-9 rounded-xs object-cover" />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-xs bg-elevated text-muted">
                    <Paperclip className="h-4 w-4" />
                  </span>
                )}
                <span className="max-w-[140px]">
                  <span className="block truncate font-medium text-ink">{item.name}</span>
                  <span className="block text-[11px] text-muted">{fileSize(item.size)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setStaged((items) => items.filter((entry) => entry.id !== item.id))}
                  aria-label={`Bỏ tệp ${item.name}`}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-xs text-muted hover:bg-elevated hover:text-ink"
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {error ? (
          <p role="alert" className="mb-2 text-meta text-danger">
            {error}
          </p>
        ) : null}

        {/* One surface holds every control, so the field never reads as three
            competing boxes sitting in a row. */}
        <div className="flex items-end gap-1 rounded-lg border border-line bg-surface p-1.5 shadow-control transition-[border-color,box-shadow] duration-140 ease-editorial focus-within:border-accent/45 focus-within:ring-[3px] focus-within:ring-accent/10">
          {!isEditing ? (
            <>
              <input
                ref={fileRef}
                type="file"
                multiple
                className="sr-only"
                onChange={(event) => void pickFiles(event.target.files)}
                tabIndex={-1}
                aria-hidden="true"
              />
              <Tooltip label="Đính kèm tệp">
                <IconButton
                  label="Đính kèm tệp"
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => fileRef.current?.click()}
                  disabled={disabled || !onUpload || uploading > 0}
                >
                  {uploading > 0 ? (
                    <Loader2 className="h-[18px] w-[18px] animate-spin" />
                  ) : (
                    <Paperclip className="h-[18px] w-[18px]" />
                  )}
                </IconButton>
              </Tooltip>
            </>
          ) : null}

          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="nexora-composer">
              Nội dung tin nhắn
            </label>
            <textarea
              id="nexora-composer"
              ref={textareaRef}
              value={body}
              disabled={disabled}
              rows={1}
              placeholder={isEditing ? "Chỉnh sửa tin nhắn…" : placeholder}
              onChange={(event) => {
                setBody(event.target.value);
                signalTyping(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void submit();
                }
                if (event.key === "Escape" && isEditing) {
                  setBody("");
                  onCancelEdit?.();
                }
              }}
              className={cn(
                "no-scrollbar block max-h-[160px] min-h-[38px] w-full resize-none bg-transparent px-2 py-2",
                "text-[14px] leading-[1.5] text-ink placeholder:text-faint",
                "focus:outline-none focus-visible:outline-none disabled:opacity-60",
              )}
            />
          </div>

          {!isEditing ? (
            <EmojiPicker
              side="top"
              align="end"
              onSelect={(emoji) => {
                setBody((value) => `${value}${emoji}`);
                textareaRef.current?.focus();
              }}
              trigger={<Smile className="h-[19px] w-[19px]" />}
              className="[&>button]:opacity-100"
              disabled={disabled}
            />
          ) : null}

          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canSend || sending || disabled}
            aria-label={isEditing ? "Lưu thay đổi" : "Gửi tin nhắn"}
            title={isEditing ? "Lưu thay đổi" : "Gửi tin nhắn"}
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm",
              "bg-ink text-canvas",
              "transition-[background-color,opacity,transform] duration-140 ease-editorial",
              "hover:opacity-90 active:scale-[0.96]",
              "disabled:pointer-events-none disabled:bg-transparent disabled:text-faint disabled:opacity-100",
            )}
          >
            {sending ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" />
            ) : (
              <ArrowUp className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>

        <p className="mt-1.5 hidden text-[11px] text-faint md:block">
          Enter để gửi · Shift + Enter để xuống dòng
        </p>
      </div>
    </div>
  );
}
