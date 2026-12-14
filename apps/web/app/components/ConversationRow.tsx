import { Pin, VolumeX } from "lucide-react";

import { Avatar } from "~/components/Avatar";
import type { Conversation } from "~/lib/types";
import { clockTime, cn, truncate } from "~/lib/utils";

export function conversationTitle(conversation: Conversation): string {
  if (conversation.type === "dm") {
    return conversation.dm_partner?.display_name ?? conversation.title ?? "Tin nhắn riêng";
  }
  return conversation.title ?? "Nhóm chưa đặt tên";
}

export function previewText(conversation: Conversation): string {
  const last = conversation.last_message;
  if (!last) return "Chưa có tin nhắn nào";

  switch (last.type) {
    case "image":
      return "Đã gửi một ảnh";
    case "file":
      return "Đã gửi một tệp";
    default:
      return truncate(last.body ?? "Tin nhắn đã bị xoá", 64);
  }
}

/**
 * One row in the inbox: avatar, title, last message preview, time and unread
 * count. Pinned and muted conversations get small inline markers rather than a
 * separate grouping so the list stays scannable.
 */
export function ConversationRow({
  conversation,
  active,
  onSelect,
}: {
  conversation: Conversation;
  active: boolean;
  onSelect: () => void;
}) {
  const title = conversationTitle(conversation);
  const unread = conversation.unread_count ?? 0;
  const isGroup = conversation.type === "group";
  const muted = conversation.muted_until ? new Date(conversation.muted_until) > new Date() : false;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "true" : undefined}
      className={cn(
        "group relative flex w-full items-start gap-3 rounded-md px-2.5 py-2.5 text-left",
        "transition-[background-color,box-shadow] duration-140 ease-editorial active:scale-[0.995]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 focus-visible:ring-offset-1 focus-visible:ring-offset-surface",
        active
          ? "bg-accent-soft shadow-control"
          : unread > 0
            ? "bg-elevated/55 hover:bg-elevated"
            : "hover:bg-elevated/80",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute -left-2 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-accent"
        />
      ) : null}

      <Avatar
        name={title}
        src={isGroup ? conversation.avatar_url : conversation.dm_partner?.avatar_url}
        size="md"
        square={isGroup}
        online={!isGroup && Boolean(conversation.dm_partner?.is_online)}
        className="mt-0.5"
      />

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-[13.5px] leading-5",
              unread > 0 ? "font-medium text-ink" : "font-normal text-ink",
            )}
          >
            {title}
          </span>
          <span
            className={cn(
              "shrink-0 text-[11px] tabular-nums leading-5",
              unread > 0 ? "font-medium text-ink" : "text-faint",
            )}
          >
            {conversation.last_message?.created_at ? clockTime(conversation.last_message.created_at) : ""}
          </span>
        </span>

        <span className="mt-0.5 flex items-center gap-1.5">
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-[12px] leading-5",
              unread > 0 ? "text-ink/75" : "text-muted",
            )}
          >
            {previewText(conversation)}
          </span>

          {conversation.pinned_at ? (
            <Pin className="h-3 w-3 shrink-0 text-faint" aria-label="Đã ghim" />
          ) : null}
          {muted ? <VolumeX className="h-3 w-3 shrink-0 text-faint" aria-label="Đã tắt thông báo" /> : null}

          {unread > 0 ? (
            <span
              className={cn(
                "flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1",
                "bg-ink text-[11px] font-semibold leading-none text-canvas tabular-nums",
              )}
            >
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}
