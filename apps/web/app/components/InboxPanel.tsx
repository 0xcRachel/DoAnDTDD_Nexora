import { Link } from "@remix-run/react";
import { Archive, Bell, MessageSquarePlus, Search, UserPlus, Users, X } from "lucide-react";
import { useMemo, useState } from "react";

import { ConversationRow, conversationTitle } from "~/components/ConversationRow";
import { EmptyState } from "~/components/EmptyState";
import { ErrorState } from "~/components/EmptyState";
import { IconButton } from "~/components/Button";
import { Menu } from "~/components/Menu";
import { SkeletonRows } from "~/components/Skeleton";
import type { Conversation, Me } from "~/lib/types";
import { cn } from "~/lib/utils";

type Filter = "all" | "unread" | "groups";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "unread", label: "Chưa đọc" },
  { id: "groups", label: "Nhóm" },
];

const searchField = [
  "h-9 w-full rounded border border-line bg-sunken pl-8 pr-8 text-[13px] text-ink",
  "shadow-well placeholder:text-faint",
  "transition-[border-color,box-shadow,background-color] duration-180 ease-editorial",
  "hover:border-line-strong",
  "focus:border-accent/70 focus:bg-surface focus:outline-none focus:ring-[3px] focus:ring-accent/15",
].join(" ");

/**
 * The inbox column: search, filters and the conversation list. Width is fixed
 * between 300 and 340px by the shell; this component only owns its interior.
 */
export function InboxPanel({
  me,
  conversations,
  activeId,
  loading,
  error,
  unreadNotifications = 0,
  onSelect,
  onNewChat,
  onNewGroup,
  onRetry,
  className,
  showMobileClose = false,
}: {
  me: Me;
  conversations: Conversation[];
  activeId: string | null;
  loading?: boolean;
  error?: unknown;
  unreadNotifications?: number;
  onSelect: (id: string) => void;
  onNewChat?: () => void;
  onNewGroup?: () => void;
  onRetry?: () => void;
  className?: string;
  showMobileClose?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showArchived, setShowArchived] = useState(false);

  const archivedCount = useMemo(
    () => conversations.filter((item) => Boolean(item.archived_at)).length,
    [conversations],
  );

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return conversations
      .filter((item) => {
        if (showArchived ? !item.archived_at : item.archived_at) return false;
        if (filter === "unread" && item.unread_count <= 0) return false;
        if (filter === "groups" && item.type !== "group") return false;
        if (!needle) return true;
        return conversationTitle(item).toLowerCase().includes(needle);
      })
      .sort((a, b) => {
        if (Boolean(a.pinned_at) !== Boolean(b.pinned_at)) return a.pinned_at ? -1 : 1;
        const aTime = a.last_message?.created_at ?? a.updated_at ?? a.created_at ?? "";
        const bTime = b.last_message?.created_at ?? b.updated_at ?? b.created_at ?? "";
        return bTime.localeCompare(aTime);
      });
  }, [conversations, filter, query, showArchived]);

  return (
    <section className={cn("flex min-w-0 flex-col bg-surface", className)} aria-label="Hộp thư">
      <header className="flex items-center gap-1.5 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[17px] font-bold leading-tight tracking-[-0.015em] text-ink">
            {me.display_name}
          </h2>
          <p className="mt-0.5 truncate text-[11.5px] leading-none text-faint">@{me.username}</p>
        </div>

        {archivedCount > 0 ? (
          <IconButton
            label={showArchived ? `Đang xem lưu trữ (${archivedCount})` : `Lưu trữ (${archivedCount})`}
            variant="ghost"
            size="sm"
            aria-pressed={showArchived}
            onClick={() => setShowArchived((value) => !value)}
          >
            <Archive className="h-[17px] w-[17px]" />
          </IconButton>
        ) : null}

        <Menu
          align="end"
          label="Bắt đầu"
          items={[
            ...(onNewChat
              ? [{ label: "Tin nhắn mới", icon: <UserPlus />, onSelect: onNewChat }]
              : []),
            ...(onNewGroup
              ? [{ label: "Tạo nhóm", icon: <Users />, onSelect: onNewGroup }]
              : []),
          ]}
          trigger={
            <IconButton label="Bắt đầu cuộc trò chuyện mới" variant="ghost" size="sm" aria-haspopup="menu">
              <MessageSquarePlus className="h-[17px] w-[17px]" />
            </IconButton>
          }
        />

        <Link
          to="/app/notifications"
          aria-label={`Thông báo${unreadNotifications > 0 ? ` (${unreadNotifications} chưa đọc)` : ""}`}
          title="Thông báo"
          className={cn(
            "relative inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted",
            "transition-[background-color,color] duration-140 ease-editorial",
            "hover:bg-elevated hover:text-ink active:scale-[0.96]",
          )}
        >
          <Bell className="h-[17px] w-[17px]" />
          {unreadNotifications > 0 ? (
            <span className="absolute right-1.5 top-1.5 h-[7px] w-[7px] rounded-full bg-danger ring-2 ring-surface" />
          ) : null}
        </Link>

        {showMobileClose ? (
          <Link
            to="/app"
            aria-label="Đóng hộp thư"
            title="Đóng"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted",
              "transition-[background-color,color] duration-140 ease-editorial",
              "hover:bg-elevated hover:text-ink md:hidden",
            )}
          >
            <X className="h-[18px] w-[18px]" />
          </Link>
        ) : null}
      </header>

      <div className="border-b border-line px-3 pb-3 pt-3">
        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-[15px] w-[15px] text-faint" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            type="search"
            placeholder="Tìm cuộc trò chuyện"
            aria-label="Tìm cuộc trò chuyện"
            className={searchField}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Xoá tìm kiếm"
              className={cn(
                "absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-xs text-muted",
                "transition-colors duration-140 ease-editorial hover:bg-elevated hover:text-ink",
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </label>

        <div className="segmented mt-2.5 flex w-full" role="group" aria-label="Lọc hội thoại">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              aria-pressed={filter === item.id}
              className="segmented-item flex-1"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
        {loading ? (
          <SkeletonRows rows={7} />
        ) : error ? (
          <ErrorState
            title="Không tải được hộp thư"
            description={error instanceof Error ? error.message : "Kiểm tra kết nối rồi thử lại."}
            onRetry={onRetry}
            className="my-6"
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title={query ? "Không tìm thấy cuộc trò chuyện" : "Hộp thư đang trống"}
            description={
              query
                ? "Thử từ khoá khác hoặc bỏ bộ lọc đang chọn."
                : "Bắt đầu một cuộc trò chuyện mới với người trong danh bạ."
            }
            className="my-4"
          />
        ) : (
          rows.map((conversation) => (
            <ConversationRow
              key={conversation.id}
              conversation={conversation}
              active={conversation.id === activeId}
              onSelect={() => onSelect(conversation.id)}
            />
          ))
        )}
      </div>
    </section>
  );
}
