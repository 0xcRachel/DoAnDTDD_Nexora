import { Link } from "@remix-run/react";
import { Bell } from "lucide-react";

import { Button } from "~/components/Button";
import { EmptyState, ErrorState } from "~/components/EmptyState";
import { PageHeader, PageShell } from "~/components/PageHeader";
import { messageOf } from "~/lib/api.error";
import { useMarkNotificationsRead, useNotifications } from "~/lib/hooks";
import { cn, relativeTime } from "~/lib/utils";

/** Types the API sends today; anything else falls back to a plain sentence. */
const kindLabels: Record<string, string> = {
  "message.group": "tin nhắn trong nhóm",
  "message.dm": "tin nhắn riêng",
  mention: "bạn được nhắc đến",
  friend_request: "lời mời kết bạn",
  friend_accept: "đã chấp nhận lời mời kết bạn",
  report: "báo cáo đã được xem xét",
};

function describe(type: string, data: Record<string, unknown> | null | undefined) {
  const sender = (data?.sender as { display_name?: string } | undefined)?.display_name;
  const title = typeof data?.title === "string" ? data.title : null;
  const preview = typeof data?.preview === "string" ? data.preview : null;

  if (sender && title) {
    return { who: sender, where: title, preview };
  }
  if (title) {
    return { who: title, where: null, preview };
  }
  return { who: kindLabels[type] ?? "Thông báo mới", where: null, preview };
}

export default function Notifications() {
  const list = useNotifications();
  const mark = useMarkNotificationsRead();
  const unread = list.data?.unread_count ?? 0;
  const items = list.data?.data ?? [];

  return (
    <div>
      <PageHeader
        title="Thông báo"
        description={unread > 0 ? `${unread} thông báo chưa đọc.` : "Bạn đã xem hết thông báo."}
        actions={
          <Button
            variant="secondary"
            loading={mark.isPending}
            disabled={!unread}
            onClick={() => mark.mutate(undefined)}
          >
            Đọc tất cả
          </Button>
        }
      />

      <PageShell>
        {list.isError ? (
          <ErrorState description={messageOf(list.error)} onRetry={() => void list.refetch()} />
        ) : null}
        {mark.isError ? (
          <p role="alert" className="mb-4 text-caption font-medium text-danger">
            {messageOf(mark.error)}
          </p>
        ) : null}
        {list.isPending ? <p className="text-caption text-muted">Đang tải…</p> : null}

        {items.length === 0 && !list.isPending ? (
          <div className="card">
            <EmptyState icon={<Bell />} title="Chưa có thông báo" description="Tin mới và lời mời sẽ hiện ở đây." />
          </div>
        ) : null}

        {items.length > 0 ? (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((item) => {
              const data = item.data ?? {};
              const conversationId = data.conversation_id;
              const messageId = data.message_id;
              const target =
                typeof conversationId === "string"
                  ? "/app/chat/" +
                    encodeURIComponent(conversationId) +
                    (typeof messageId === "string" ? "?message=" + encodeURIComponent(messageId) : "")
                  : item.type.startsWith("friend_")
                    ? "/app/contacts"
                    : null;
              const copy = describe(item.type, data);
              const isUnread = !item.read_at;

              return (
                <li
                  key={item.id}
                  className={cn("group flex items-start gap-3 px-4 py-3.5", isUnread && "bg-accent-soft/30")}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                      isUnread ? "bg-accent" : "bg-transparent",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-1.5">
                      <span className="text-[13.5px] font-medium text-ink">{copy.who}</span>
                      {copy.where ? (
                        <>
                          <span className="text-meta text-faint">trong</span>
                          <span className="text-[13.5px] font-medium text-ink">{copy.where}</span>
                        </>
                      ) : null}
                      <span className="ml-auto shrink-0 text-meta text-faint">
                        {relativeTime(item.created_at)}
                      </span>
                    </div>
                    {copy.preview ? (
                      <p className="mt-0.5 truncate text-caption text-muted">{copy.preview}</p>
                    ) : null}
                    <div className="mt-1 flex items-center gap-3">
                      {target ? (
                        <Link
                          to={target}
                          onClick={() => {
                            if (isUnread && typeof item.id === "string") mark.mutate([item.id]);
                          }}
                          className="text-meta font-medium text-accent transition-colors duration-140 hover:underline"
                        >
                          Mở
                        </Link>
                      ) : null}
                      {isUnread ? (
                        <button
                          type="button"
                          onClick={() => mark.mutate([item.id])}
                          className="text-meta text-muted transition-colors duration-140 hover:text-ink"
                        >
                          Đánh dấu đã đọc
                        </button>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </PageShell>
    </div>
  );
}
