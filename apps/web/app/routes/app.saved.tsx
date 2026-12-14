import { Link } from "@remix-run/react";
import { Bookmark } from "lucide-react";

import { EmptyState, ErrorState } from "~/components/EmptyState";
import { PageHeader, PageShell } from "~/components/PageHeader";
import { messageOf } from "~/lib/api.error";
import { useSaved } from "~/lib/hooks";
import { relativeTime } from "~/lib/utils";

export default function Saved() {
  const list = useSaved();
  const count = list.data?.data.length ?? 0;

  return (
    <div>
      <PageHeader
        title="Tin nhắn đã lưu"
        description={count > 0 ? `${count} tin nhắn bạn đã đánh dấu.` : "Những tin bạn muốn xem lại."}
        backTo="/app"
      />
      <PageShell>
        {list.isPending ? <p className="text-caption text-muted">Đang tải…</p> : null}
        {list.isError ? (
          <ErrorState description={messageOf(list.error)} onRetry={() => void list.refetch()} />
        ) : null}
        {count === 0 && !list.isPending ? (
          <div className="card">
            <EmptyState
              icon={<Bookmark />}
              title="Chưa lưu tin nhắn nào"
              description="Giữ chuột trên một tin nhắn rồi chọn Lưu tin nhắn."
            />
          </div>
        ) : null}
        {count > 0 ? (
          <ul className="card divide-y divide-line overflow-hidden">
            {list.data?.data.map(({ conversation, message, saved_at }) => (
              <li key={message.id}>
                <Link
                  to={"/app/chat/" + conversation.id + "?message=" + message.id}
                  className="block px-4 py-3.5 transition-colors duration-140 ease-editorial hover:bg-elevated/60"
                >
                  <div className="flex items-baseline gap-2 text-meta text-faint">
                    <span className="truncate font-medium text-muted">
                      {conversation.title ?? message.sender?.display_name ?? "Hội thoại"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{relativeTime(saved_at)}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-ink">
                    {message.deleted_at ? "Tin nhắn đã bị xoá" : message.body || "Tệp đính kèm"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </PageShell>
    </div>
  );
}
