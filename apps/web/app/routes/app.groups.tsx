import { Link } from "@remix-run/react";
import { ChevronRight, MessagesSquare, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Avatar } from "~/components/Avatar";
import { Button } from "~/components/Button";
import { conversationTitle, previewText } from "~/components/ConversationRow";
import { EmptyState, ErrorState } from "~/components/EmptyState";
import { Input } from "~/components/Field";
import { PageHeader, PageShell } from "~/components/PageHeader";
import { QuickCreateGroup } from "~/components/QuickCreateGroup";
import { messageOf } from "~/lib/api.error";
import { useConversations } from "~/lib/hooks";
import { clockTime } from "~/lib/utils";

export default function Groups() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const list = useConversations();

  const groups = useMemo(() => (list.data ?? []).filter((chat) => chat.type === "group"), [list.data]);
  const visible = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return groups;
    return groups.filter((group) => conversationTitle(group).toLowerCase().includes(needle));
  }, [groups, term]);

  return (
    <div>
      <PageHeader
        title="Nhóm"
        description="Các nhóm bạn đang tham gia, mới nhất trước."
        backTo="/app/contacts"
        actions={
          <>
            <Button variant="secondary" asChild className="hidden sm:inline-flex">
              <Link to="/app/contacts">Danh bạ</Link>
            </Button>
            <Button onClick={() => setOpen(true)}>Tạo nhóm</Button>
          </>
        }
      >
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <Input
            aria-label="Tìm nhóm"
            placeholder="Tìm nhóm"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            className="pl-9"
          />
        </div>
      </PageHeader>

      <PageShell>
        {list.isPending ? (
          <ul className="card divide-y divide-line overflow-hidden" aria-hidden="true">
            {[0, 1, 2, 3].map((row) => (
              <li key={row} className="flex animate-pulse items-center gap-3.5 px-4 py-3.5">
                <span className="h-11 w-11 shrink-0 rounded bg-elevated" />
                <span className="min-w-0 flex-1 space-y-2">
                  <span className="block h-3 w-40 rounded-xs bg-elevated" />
                  <span className="block h-2.5 w-24 rounded-xs bg-elevated" />
                </span>
              </li>
            ))}
          </ul>
        ) : list.isError ? (
          <ErrorState description={messageOf(list.error)} onRetry={() => void list.refetch()} />
        ) : groups.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<MessagesSquare />}
              title="Chưa có nhóm nào"
              description="Tạo một nhóm cho lớp học, đồ án hoặc hội bạn thân."
              action={<Button onClick={() => setOpen(true)}>Tạo nhóm đầu tiên</Button>}
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="card">
            <EmptyState
              title="Không tìm thấy nhóm phù hợp"
              description={`Không có nhóm nào khớp với “${term.trim()}”.`}
              action={
                <Button variant="secondary" size="sm" onClick={() => setTerm("")}>
                  Xóa tìm kiếm
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {visible.map((group) => {
              const count = group.member_count ?? group.members?.length ?? 0;
              const unread = group.unread_count ?? 0;
              return (
                <li key={group.id}>
                  <Link
                    to={"/app/chat/" + group.id}
                    className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors duration-140 ease-editorial hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40"
                  >
                    <Avatar
                      size="md"
                      square
                      name={conversationTitle(group)}
                      src={group.avatar_url}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="truncate text-[14px] font-medium text-ink">{conversationTitle(group)}</p>
                        <span className="ml-auto shrink-0 text-meta tabular-nums text-faint">
                          {group.last_message?.created_at ? clockTime(group.last_message.created_at) : ""}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p className="min-w-0 truncate text-caption text-muted">
                          <span className="text-faint">{count} thành viên</span>
                          <span className="px-1.5 text-faint" aria-hidden="true">
                            ·
                          </span>
                          {previewText(group)}
                        </p>
                        {unread > 0 ? (
                          <span className="ml-auto flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-semibold tabular-nums leading-none text-canvas">
                            {unread > 99 ? "99+" : unread}
                          </span>
                        ) : (
                          <ChevronRight
                            className="ml-auto h-4 w-4 shrink-0 text-faint opacity-0 transition-opacity duration-140 group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {visible.length > 0 ? (
          <p className="mt-3 text-meta text-faint">
            {visible.length} nhóm{term.trim() ? ` khớp “${term.trim()}”` : ""}
          </p>
        ) : null}
      </PageShell>

      <QuickCreateGroup open={open} onOpenChange={setOpen} />
    </div>
  );
}
