import { Link, useNavigate } from "@remix-run/react";
import { MoreHorizontal, Search, UserRound } from "lucide-react";
import { useState } from "react";

import { Avatar } from "~/components/Avatar";
import { Button, IconButton } from "~/components/Button";
import { EmptyState, ErrorState } from "~/components/EmptyState";
import { Input } from "~/components/Field";
import { Menu } from "~/components/Menu";
import { PageHeader, PageShell } from "~/components/PageHeader";
import { QuickCreateGroup } from "~/components/QuickCreateGroup";
import { messageOf } from "~/lib/api.error";
import {
  useAcceptFriend,
  useBlockUser,
  useContactRequest,
  useContacts,
  useCreateDm,
  useDeclineFriend,
  useRemoveFriend,
  useSearchUsers,
  useUnblockUser,
} from "~/lib/hooks";
import { toast } from "~/lib/toast";
import { cn } from "~/lib/utils";
import type { User } from "~/lib/types";

export default function Contacts() {
  const [term, setTerm] = useState("");
  const [creating, setCreating] = useState(false);
  const list = useContacts();
  const search = useSearchUsers(term);
  const ask = useContactRequest();
  const accept = useAcceptFriend();
  const decline = useDeclineFriend();
  const remove = useRemoveFriend();
  const block = useBlockUser();
  const unblock = useUnblockUser();
  const direct = useCreateDm();
  const navigate = useNavigate();
  const errors = { onError: (error: unknown) => toast.error(messageOf(error)) };
  const data = list.data;
  const friendIds = new Set(data?.friends.map((user) => user.id));

  function row(user: User, actions: React.ReactNode) {
    return (
      <li
        key={user.id}
        className="flex items-center gap-3 px-4 py-3 transition-colors duration-140 ease-editorial hover:bg-elevated/60"
      >
        <Avatar size="sm" name={user.display_name} src={user.avatar_url} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium text-ink">{user.display_name}</p>
          <p className="truncate text-meta text-faint">@{user.username}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
      </li>
    );
  }

  return (
    <div>
      <PageHeader
        title="Danh bạ"
        description="Bạn bè, lời mời và những người bạn đã chặn."
        actions={
          <>
            <Button variant="secondary" asChild className="hidden sm:inline-flex">
              <Link to="/app/groups">Nhóm</Link>
            </Button>
            <Button onClick={() => setCreating(true)}>Tạo nhóm</Button>
          </>
        }
      >
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <Input
            aria-label="Tìm người dùng"
            placeholder="Tìm theo tên hoặc tên người dùng"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            className="pl-9"
          />
        </div>
      </PageHeader>

      <PageShell className="space-y-6">
        {term.trim().length >= 2 ? (
          <section>
            <h2 className="mb-2 text-[13px] font-semibold text-ink">Kết quả tìm kiếm</h2>
            <div className="card overflow-hidden">
              {search.isError ? (
                <ErrorState description={messageOf(search.error)} onRetry={() => void search.refetch()} />
              ) : search.data?.data.length === 0 ? (
                <EmptyState title="Không tìm thấy người dùng" description="Thử một tên khác." />
              ) : (
                <ul className="divide-y divide-line">
                  {search.data?.data.map((user) =>
                    row(
                      user,
                      friendIds.has(user.id) ? (
                        <span className="text-meta text-faint">Đã là bạn</span>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={ask.isPending}
                          onClick={() =>
                            ask.mutate(user.username, {
                              ...errors,
                              onSuccess: () => toast.success("Đã gửi lời mời kết bạn."),
                            })
                          }
                        >
                          Kết bạn
                        </Button>
                      ),
                    ),
                  )}
                </ul>
              )}
            </div>
          </section>
        ) : null}

        {list.isPending ? (
          <p className="text-caption text-muted">Đang tải danh bạ…</p>
        ) : list.isError ? (
          <ErrorState description={messageOf(list.error)} onRetry={() => void list.refetch()} />
        ) : data ? (
          <>
            <section>
              <h2 className="mb-2 text-[13px] font-semibold text-ink">
                Bạn bè
                <span className="ml-2 font-normal text-faint">{data.friends.length}</span>
              </h2>
              <div className="card overflow-hidden">
                {data.friends.length === 0 ? (
                  <EmptyState
                    icon={<UserRound />}
                    title="Chưa có bạn bè"
                    description="Tìm người dùng ở ô phía trên để gửi lời mời."
                  />
                ) : (
                  <ul className="divide-y divide-line">
                    {data.friends.map((user) =>
                      row(
                        user,
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              direct.mutate(user.id, {
                                ...errors,
                                onSuccess: (chat) => navigate("/app/chat/" + chat.id),
                              })
                            }
                          >
                            Nhắn tin
                          </Button>
                          <Menu
                            align="end"
                            label={user.display_name}
                            trigger={
                              <IconButton
                                label={`Tuỳ chọn cho ${user.display_name}`}
                                size="sm"
                                aria-haspopup="menu"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </IconButton>
                            }
                            items={[
                              {
                                label: "Hủy kết bạn",
                                danger: true,
                                onSelect: () => remove.mutate(user.id, errors),
                              },
                              {
                                label: "Chặn người dùng",
                                danger: true,
                                onSelect: () => block.mutate(user.id, errors),
                              },
                            ]}
                          />
                        </>,
                      ),
                    )}
                  </ul>
                )}
              </div>
            </section>

            {data.incoming.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold text-ink">
                  Lời mời đã nhận
                  <span className="ml-2 font-normal text-faint">{data.incoming.length}</span>
                </h2>
                <div className="card overflow-hidden">
                  <ul className="divide-y divide-line">
                    {data.incoming.map((item) =>
                      row(
                        item.user,
                        <>
                          <Button size="sm" onClick={() => accept.mutate(item.id, errors)}>
                            Chấp nhận
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => decline.mutate(item.id, errors)}
                          >
                            Từ chối
                          </Button>
                        </>,
                      ),
                    )}
                  </ul>
                </div>
              </section>
            ) : null}

            {data.outgoing.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold text-ink">
                  Lời mời đã gửi
                  <span className="ml-2 font-normal text-faint">{data.outgoing.length}</span>
                </h2>
                <div className="card overflow-hidden">
                  <ul className="divide-y divide-line">
                    {data.outgoing.map((item) =>
                      row(item.user, <span className="text-meta text-faint">Đang chờ</span>),
                    )}
                  </ul>
                </div>
              </section>
            ) : null}

            {data.blocked.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold text-ink">
                  Đã chặn
                  <span className="ml-2 font-normal text-faint">{data.blocked.length}</span>
                </h2>
                <div className="card overflow-hidden">
                  <ul className={cn("divide-y divide-line")}>
                    {data.blocked.map((user) =>
                      row(
                        user,
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => unblock.mutate(user.id, errors)}
                        >
                          Bỏ chặn
                        </Button>,
                      ),
                    )}
                  </ul>
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </PageShell>

      <QuickCreateGroup open={creating} onOpenChange={setCreating} />
    </div>
  );
}
