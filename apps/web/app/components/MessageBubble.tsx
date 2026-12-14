import {
  Bookmark,
  BookmarkCheck,
  Download,
  FileText,
  MoreHorizontal,
  Pin,
  Pencil,
  Reply,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";

import { Avatar } from "~/components/Avatar";
import { EmojiPicker } from "~/components/EmojiPicker";
import { ImageLightbox } from "~/components/ImageLightbox";
import { Menu } from "~/components/Menu";
import { ReactionBar } from "~/components/ReactionBar";
import { ReadReceipt } from "~/components/ReadReceipt";
import { Tooltip } from "~/components/Tooltip";
import type { Attachment, Message } from "~/lib/types";
import { clockTime, cn, fileSize } from "~/lib/utils";

function AttachmentList({ attachments, mine }: { attachments: Attachment[]; mine: boolean }) {
  const [viewer, setViewer] = useState<number | null>(null);
  // The thumbnail that opened the viewer: the dialog is controlled without a
  // Radix trigger, so it has nothing of its own to hand focus back to.
  const opener = useRef<HTMLButtonElement | null>(null);

  function openViewer(position: number, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setViewer(position);
  }

  if (attachments.length === 0) return null;

  const images = attachments.filter((item) => item.is_image);
  const files = attachments.filter((item) => !item.is_image);

  return (
    <div className="space-y-2">
      {images.length > 0 ? (
        images.length === 1 ? (
          <button
            type="button"
            onClick={(event) => openViewer(0, event.currentTarget)}
            aria-label={`Xem ảnh ${images[0].original_name}`}
            className="group/image block w-fit max-w-full cursor-zoom-in overflow-hidden rounded-md border border-line bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <img
              src={images[0].preview_url ?? images[0].url}
              alt={images[0].original_name}
              loading="lazy"
              className="max-h-[20rem] w-auto max-w-full object-cover"
            />
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {images.slice(0, 4).map((image, position) => (
              <button
                key={image.id}
                type="button"
                onClick={(event) => openViewer(position, event.currentTarget)}
                aria-label={`Xem ảnh ${image.original_name}`}
                className="relative block cursor-zoom-in overflow-hidden rounded-md border border-line bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <img
                  src={image.preview_url ?? image.url}
                  alt={image.original_name}
                  loading="lazy"
                  className="h-32 w-full object-cover"
                />
                {position === 3 && images.length > 4 ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-scrim/55 text-[15px] font-semibold text-white">
                    +{images.length - 4}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        )
      ) : null}

      {files.map((file) => (
        <a
          key={file.id}
          href={file.url}
          className={cn(
            "flex items-center gap-2.5 rounded-lg border px-2.5 py-2 transition-colors duration-140 ease-editorial",
            mine
              ? "border-bubble-ink/20 bg-bubble-ink/10 hover:bg-bubble-ink/15"
              : "border-line bg-surface hover:bg-elevated",
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded",
              mine ? "bg-bubble-ink/15" : "bg-elevated",
            )}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-medium">{file.original_name}</span>
            <span className={cn("block text-[11px]", mine ? "text-bubble-ink/70" : "text-muted")}>
              {fileSize(file.size_bytes)}
            </span>
          </span>
          <Download className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
          <span className="sr-only">Tải xuống {file.original_name}</span>
        </a>
      ))}

      <ImageLightbox
        images={images}
        index={viewer}
        onIndexChange={setViewer}
        onClose={() => setViewer(null)}
        returnFocusTo={opener}
      />
    </div>
  );
}

export interface MessageBubbleProps {
  message: Message;
  mine: boolean;
  isGroup: boolean;
  senderName?: string;
  showAvatar?: boolean;
  showSender?: boolean;
  read?: boolean;
  pinned?: boolean;
  canModerate?: boolean;
  onReact: (emoji: string) => void;
  onReply?: () => void;
  onTogglePin?: () => void;
  onToggleBookmark?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onReport?: () => void;
  onRetry?: () => void;
}

/**
 * A single message row. Every action shown here is wired to a real mutation by
 * the chat route; nothing is rendered as decoration.
 */
export function MessageBubble({
  message,
  mine,
  isGroup,
  senderName,
  showAvatar = true,
  showSender = true,
  read = false,
  pinned = false,
  canModerate = false,
  onReact,
  onReply,
  onTogglePin,
  onToggleBookmark,
  onEdit,
  onDelete,
  onReport,
  onRetry,
}: MessageBubbleProps) {
  const deleted = Boolean(message.deleted_at);
  const pending = message.id.startsWith("local-");
  const canEdit = mine && !deleted && message.type === "text" && Boolean(onEdit);
  const canDelete = (mine || canModerate) && !deleted && Boolean(onDelete);

  return (
    <div
      className={cn("group flex w-full gap-2 px-1", mine ? "flex-row-reverse" : "flex-row")}
      aria-label={mine ? "Tin nhắn của bạn" : `Tin nhắn từ ${senderName ?? "người dùng"}`}
    >
      {!mine ? (
        // Symmetric avatar gutter only on the incoming side: a reserved empty
        // column on the right would eat 44px of the bubble on narrow screens.
        <div className="w-9 shrink-0">
          {showAvatar ? (
            <Avatar name={senderName ?? message.sender?.display_name} src={message.sender?.avatar_url} size="sm" />
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "flex min-w-0 flex-col",
          mine ? "max-w-full items-end" : "max-w-[calc(100%-2.5rem)] items-start",
        )}
      >
        {isGroup && !mine && showSender ? (
          <span className="mb-1 px-1 text-[11.5px] font-semibold text-muted">
            {senderName ?? message.sender?.display_name ?? "Thành viên"}
          </span>
        ) : null}

        <div className={cn("flex items-end gap-1.5", mine ? "flex-row-reverse" : "flex-row")}>
          <div className={cn("flex min-w-0 flex-col", mine ? "items-end" : "items-start")}>
            <div
              className={cn(
                "relative max-w-[min(100%,34rem)] rounded-lg px-3.5 py-2 text-[14px] leading-[1.55]",
                deleted
                  ? "border border-dashed border-line bg-transparent italic text-muted"
                  : mine
                    ? "rounded-br-xs bg-bubble text-bubble-ink"
                    : "rounded-bl-xs border border-line bg-surface text-ink shadow-control",
                pending && "opacity-60",
              )}
            >
              {!deleted && !pending ? (
                <span
                  className={cn(
                    "absolute z-10 flex items-center gap-0.5 rounded-sm border border-line bg-surface py-0.5 pl-0.5 pr-1 shadow-float",
                    "-top-[30px]",
                    "opacity-0 transition-opacity duration-140 ease-editorial",
                    "pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100",
                    mine ? "right-2" : "left-2",
                  )}
                >
                  <EmojiPicker onSelect={onReact} />

                  {onReply ? (
                    <Tooltip label="Trả lời">
                      <button
                        type="button"
                        onClick={onReply}
                        aria-label="Trả lời"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted transition-colors duration-140 ease-editorial hover:bg-elevated hover:text-ink"
                      >
                        <Reply className="h-[14px] w-[14px]" />
                      </button>
                    </Tooltip>
                  ) : null}

                  {onToggleBookmark ? (
                    <Tooltip label={message.bookmarked ? "Bỏ lưu" : "Lưu tin nhắn"}>
                      <button
                        type="button"
                        onClick={onToggleBookmark}
                        aria-label={message.bookmarked ? "Bỏ lưu" : "Lưu tin nhắn"}
                        aria-pressed={message.bookmarked}
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-sm transition-colors duration-140 ease-editorial hover:bg-elevated",
                          message.bookmarked ? "text-accent" : "text-muted hover:text-ink",
                        )}
                      >
                        {message.bookmarked ? (
                          <BookmarkCheck className="h-[14px] w-[14px]" />
                        ) : (
                          <Bookmark className="h-[14px] w-[14px]" />
                        )}
                      </button>
                    </Tooltip>
                  ) : null}

                  <Menu
                    align={mine ? "end" : "start"}
                    label="Tuỳ chọn tin nhắn"
                    trigger={
                      <button
                        type="button"
                        aria-label="Tuỳ chọn tin nhắn"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted transition-colors duration-140 ease-editorial hover:bg-elevated hover:text-ink"
                      >
                        <MoreHorizontal className="h-[15px] w-[15px]" />
                      </button>
                    }
                    items={[
                      ...(onReply ? [{ label: "Trả lời", icon: <Reply />, onSelect: onReply }] : []),
                      ...(onTogglePin
                        ? [
                            {
                              label: pinned ? "Bỏ ghim" : "Ghim tin nhắn",
                              icon: <Pin />,
                              onSelect: () => onTogglePin(),
                            },
                          ]
                        : []),
                      ...(canEdit ? [{ label: "Chỉnh sửa", icon: <Pencil />, onSelect: () => onEdit?.() }] : []),
                      ...(!mine && onReport
                        ? [
                            {
                              label: "Báo cáo tin nhắn",
                              icon: <ShieldAlert />,
                              separatorBefore: true,
                              onSelect: () => onReport(),
                            },
                          ]
                        : []),
                      ...(canDelete
                        ? [
                            {
                              label: "Xoá tin nhắn",
                              icon: <Trash2 />,
                              danger: true,
                              separatorBefore: true,
                              onSelect: () => onDelete?.(),
                            },
                          ]
                        : []),
                    ]}
                  />
                </span>
              ) : null}

              {deleted ? (
                <span className="text-[13px]">Tin nhắn đã bị xoá</span>
              ) : (
                <div className="space-y-2">
                  {message.reply_to ? (
                    <div
                      className={cn(
                        "flex min-w-0 items-stretch gap-2 rounded-sm py-1 pl-2 pr-2.5 text-[12px] leading-snug",
                        mine ? "bg-bubble-ink/10" : "bg-sunken",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "w-0.5 shrink-0 rounded-full",
                          mine ? "bg-bubble-ink/50" : "bg-line-strong",
                        )}
                      />
                      <span className="min-w-0">
                        <span className={cn("block font-medium", mine ? "text-bubble-ink" : "text-ink")}>
                          Trả lời
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 line-clamp-2 block",
                            mine ? "text-bubble-ink/75" : "text-muted",
                          )}
                        >
                          {message.reply_to.body
                            ? message.reply_to.body
                            : message.reply_to.type === "image"
                              ? "Ảnh"
                              : "Tệp"}
                        </span>
                      </span>
                    </div>
                  ) : null}
                  {message.body ? (
                    <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.body}</p>
                  ) : null}
                  <AttachmentList attachments={message.attachments} mine={mine} />
                </div>
              )}

              {message.edited_at && !deleted ? (
                <span className={cn("mt-1 block text-[10.5px]", mine ? "text-bubble-ink/70" : "text-muted")}>
                  đã chỉnh sửa
                </span>
              ) : null}
            </div>

            <ReactionBar
              reactions={message.reactions}
              myReactions={message.my_reactions}
              onToggle={onReact}
              disabled={deleted}
              className={mine ? "justify-end" : "justify-start"}
            />
          </div>

          <span className="flex shrink-0 items-center gap-1 self-end pb-0.5">
            {mine ? (
              <>
                <time
                  dateTime={message.created_at}
                  tabIndex={0}
                  className={cn(
                    "select-none text-[10.5px] tabular-nums opacity-0 transition-opacity duration-140 ease-editorial",
                    "group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100",
                    mine ? "text-muted" : "text-muted",
                  )}
                >
                  {clockTime(message.created_at)}
                </time>
                {pending ? (
                  <span className="h-3 w-3 animate-spin rounded-full border border-muted border-t-transparent" />
                ) : (
                  <ReadReceipt read={read} />
                )}
              </>
            ) : (
              <time
                dateTime={message.created_at}
                tabIndex={0}
                className="select-none text-[10.5px] tabular-nums text-muted opacity-0 transition-opacity duration-140 ease-editorial group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
              >
                {clockTime(message.created_at)}
              </time>
            )}
          </span>
        </div>

        {pending && onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 text-[11px] font-medium text-danger hover:underline"
          >
            Gửi lại
          </button>
        ) : null}
      </div>
    </div>
  );
}
