import * as RadixDialog from "@radix-ui/react-dialog";
import { useNavigate } from "@remix-run/react";
import {
  Bell,
  Bookmark,
  CornerDownLeft,
  MessageSquare,
  MessagesSquare,
  Search,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { conversationTitle } from "~/components/ConversationRow";
import { useConversations, useMessageSearch } from "~/lib/hooks";
import type { Conversation, SearchHit } from "~/lib/types";
import { cn, relativeTime, truncate } from "~/lib/utils";

interface PaletteItem {
  key: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  onSelect: () => void;
  group: "conversations" | "messages" | "actions";
}

function actionItems(navigate: (to: string) => void): PaletteItem[] {
  const entries: { to: string; label: string; hint: string; icon: ReactNode }[] = [
    { to: "/app", label: "Hộp thư", hint: "Tất cả cuộc trò chuyện", icon: <MessageSquare className="h-4 w-4" /> },
    { to: "/app/contacts", label: "Danh bạ", hint: "Bạn bè và lời mời", icon: <Users className="h-4 w-4" /> },
    { to: "/app/groups", label: "Nhóm", hint: "Nhóm bạn tham gia", icon: <MessagesSquare className="h-4 w-4" /> },
    { to: "/app/saved", label: "Đã lưu", hint: "Tin nhắn đã đánh dấu", icon: <Bookmark className="h-4 w-4" /> },
    { to: "/app/notifications", label: "Thông báo", hint: "Hoạt động gần đây", icon: <Bell className="h-4 w-4" /> },
    { to: "/app/settings/profile", label: "Cài đặt", hint: "Hồ sơ và tuỳ chọn", icon: <Settings className="h-4 w-4" /> },
  ];

  return entries.map((entry) => ({
    key: `action:${entry.to}`,
    label: entry.label,
    hint: entry.hint,
    icon: entry.icon,
    group: "actions" as const,
    onSelect: () => navigate(entry.to),
  }));
}

function GroupHeading({ children }: { children: ReactNode }) {
  return (
    <li role="presentation" className="label px-3 pb-1 pt-3 text-[10.5px] text-muted">
      {children}
    </li>
  );
}

function messagePreview(hit: SearchHit): string {
  if (hit.body) return truncate(hit.body, 52);
  if (hit.attachments.length > 0) return "Tệp đính kèm";
  return "(không có nội dung)";
}

/**
 * Command palette (⌘/Ctrl + K): jump to a conversation, an action, or a message
 * hit. Keyboard-first, opens over the shell without reflowing the layout.
 */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement | null>(null);

  const conversationsQuery = useConversations();
  const searchQuery = useMessageSearch(query, null);

  const conversations = conversationsQuery.data ?? [];
  const messages = searchQuery.data?.data ?? [];

  const q = query.trim().toLowerCase();

  const items = useMemo<PaletteItem[]>(() => {
    const conversationItems = conversations
      .filter((conversation) => !q || conversationTitle(conversation).toLowerCase().includes(q))
      .slice(0, 6)
      .map<PaletteItem>((conversation: Conversation) => ({
        key: `conversation:${conversation.id}`,
        label: conversationTitle(conversation),
        hint: conversation.last_message
          ? truncate(conversation.last_message.body ?? "Tệp đính kèm", 42)
          : "Chưa có tin nhắn",
        icon:
          conversation.type === "group" ? (
            <MessagesSquare className="h-4 w-4" />
          ) : (
            <UserRound className="h-4 w-4" />
          ),
        group: "conversations",
        onSelect: () => navigate(`/app/chat/${conversation.id}`),
      }));

    const messageItems = messages.slice(0, 6).map<PaletteItem>((hit: SearchHit) => ({
      key: `message:${hit.id}`,
      label: messagePreview(hit),
      hint: `${hit.conversation.title ?? "Cuộc trò chuyện"} · ${relativeTime(hit.created_at)}`,
      icon: <Search className="h-4 w-4" />,
      group: "messages",
      onSelect: () => navigate(`/app/chat/${hit.conversation.id}?message=${hit.id}`),
    }));

    const actions = actionItems(navigate).filter((item) => !q || item.label.toLowerCase().includes(q));

    return [...conversationItems, ...messageItems, ...actions];
  }, [conversations, messages, navigate, q]);

  useEffect(() => {
    setActive(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function run(item: PaletteItem | undefined) {
    if (!item) return;
    onOpenChange(false);
    item.onSelect();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (items.length === 0 ? 0 : (index + 1) % items.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (items.length === 0 ? 0 : (index - 1 + items.length) % items.length));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      run(items[active]);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(items.length - 1, 0));
    }
  }

  let lastGroup: PaletteItem["group"] | null = null;

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-[60] bg-scrim/45 backdrop-blur-[3px] data-[state=open]:animate-fade-in" />
        <RadixDialog.Content
          aria-describedby={undefined}
          className={cn(
            "fixed left-1/2 top-[10vh] z-[60] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 sm:top-[14vh]",
            "overflow-hidden rounded-xl border border-line bg-surface shadow-pop focus:outline-none",
            "data-[state=open]:animate-fade-in",
          )}
        >
          <RadixDialog.Title className="sr-only">Tìm kiếm nhanh</RadixDialog.Title>

          <div className="flex items-center gap-2.5 border-b border-line px-4">
            <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Tìm cuộc trò chuyện, tin nhắn hoặc lệnh…"
              aria-label="Tìm kiếm nhanh"
              role="combobox"
              aria-expanded="true"
              aria-controls="command-palette-list"
              aria-activedescendant={
                items[active] ? `palette-${items[active].key.replace(/[^\w-]/g, "_")}` : undefined
              }
              className="h-12 min-w-0 flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-muted focus:outline-none"
            />
            <kbd className="hidden shrink-0 rounded border border-line px-1.5 py-0.5 text-[10.5px] font-medium text-muted sm:block">
              ESC
            </kbd>
          </div>

          <ul
            ref={listRef}
            id="command-palette-list"
            role="listbox"
            aria-label="Kết quả tìm kiếm nhanh"
            className="max-h-[52vh] min-h-[120px] overflow-y-auto px-2 pb-2"
          >
            {items.length === 0 ? (
              <li className="px-3 py-8 text-center text-[13px] text-muted">
                Không tìm thấy kết quả cho “{query.trim()}”.
              </li>
            ) : (
              items.map((item, index) => {
                const showHeading = item.group !== lastGroup;
                lastGroup = item.group;
                const heading =
                  item.group === "conversations"
                    ? "Cuộc trò chuyện"
                    : item.group === "messages"
                      ? "Tin nhắn"
                      : "Điều hướng";

                return (
                  <Fragment key={item.key}>
                    {showHeading ? <GroupHeading>{heading}</GroupHeading> : null}
                    <li
                      role="option"
                      aria-selected={index === active}
                      id={`palette-${item.key.replace(/[^\w-]/g, "_")}`}
                      data-index={index}
                      onMouseMove={() => setActive(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => run(item)}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded px-3 py-2",
                        "transition-colors duration-100 ease-editorial",
                        index === active ? "bg-elevated text-ink" : "text-ink/85 hover:bg-elevated",
                      )}
                    >
                      <span className="shrink-0 text-muted [&>svg]:h-4 [&>svg]:w-4">{item.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium">{item.label}</span>
                        {item.hint ? (
                          <span className="block truncate text-[11.5px] text-muted">{item.hint}</span>
                        ) : null}
                      </span>
                      {index === active ? (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                      ) : null}
                    </li>
                  </Fragment>
                );
              })
            )}
          </ul>

          <div className="flex items-center justify-end gap-3 border-t border-line px-4 py-2 text-[11px] text-muted">
            <span className="hidden items-center gap-2 sm:flex">
              <span>↑↓ di chuyển</span>
              <span aria-hidden="true">·</span>
              <span>↵ chọn</span>
            </span>
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
