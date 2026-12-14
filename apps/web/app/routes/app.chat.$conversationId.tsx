import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { Link, useLoaderData, useSearchParams } from "@remix-run/react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Info, MessageSquare, Pin } from "lucide-react";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "~/components/Avatar";
import { Button, IconButton } from "~/components/Button";
import { Composer } from "~/components/Composer";
import { ConfirmDialog } from "~/components/ConfirmDialog";
import { conversationTitle } from "~/components/ConversationRow";
import { DetailsPanel } from "~/components/DetailsPanel";
import { Drawer } from "~/components/Drawer";
import { EmptyState, ErrorState } from "~/components/EmptyState";
import { Field, Textarea } from "~/components/Field";
import { DayDivider, MessageGroup, type MessageActions } from "~/components/MessageGroup";
import { Modal } from "~/components/Modal";
import { TypingIndicator } from "~/components/TypingIndicator";
import { useActiveChat } from "~/lib/active";
import { api } from "~/lib/api.client";
import { messageOf } from "~/lib/api.error";
import { ApiError, apiJson, requireBootstrap } from "~/lib/api.server";
import {
  flattenMessages, useAddMember, useContacts, useConversation, useConversationState, useDeleteMessage,
  useEditMessage, useMarkRead, useMessages, usePinned, useRemoveMember, useReport, useSendMessage,
  useToggleBookmark, useTogglePin, useToggleReaction, useTypingSignal, useUploadAttachment,
} from "~/lib/hooks";
import { revealBatch } from "~/lib/motion";
import { keys } from "~/lib/query";
import { useReceiptStore } from "~/lib/receipts";
import { toast } from "~/lib/toast";
import { useTypingStore } from "~/lib/typing";
import type { Conversation, Message, MessagesPage } from "~/lib/types";
import { dayLabel } from "~/lib/utils";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user, app } = await requireBootstrap(request);
  if (!params.conversationId) throw new Response("Không tìm thấy hội thoại.", { status: 404 });
  const path = "/api/v1/conversations/" + encodeURIComponent(params.conversationId);
  try {
    const [conversation, messages] = await Promise.all([
      apiJson<Conversation>(request, path),
      apiJson<MessagesPage>(request, path + "/messages?limit=40"),
    ]);
    return json({ user, app, conversation, messages, fetchedAt: Date.now() });
  } catch (error) {
    if (error instanceof ApiError) throw new Response(error.message, { status: error.status });
    throw error;
  }
}

export default function ChatRoute() {
  const seed = useLoaderData<typeof loader>();
  return <Chat key={seed.conversation.id} seed={seed} />;
}

function Chat({ seed }: { seed: ReturnType<typeof useLoaderData<typeof loader>> }) {
  const { user, app } = seed;
  const id = seed.conversation.id;
  const client = useQueryClient();
  const conversation = useConversation(id, seed.conversation, seed.fetchedAt).data ?? seed.conversation;
  const pages = useMessages(id, seed.messages, seed.fetchedAt);
  const messages = useMemo(() => flattenMessages(pages.data), [pages.data]);
  const [search] = useSearchParams();
  const target = search.get("message");
  const [highlight, setHighlight] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [reply, setReply] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [deleting, setDeleting] = useState<Message | null>(null);
  const [reporting, setReporting] = useState<Message | "partner" | null>(null);
  const [adding, setAdding] = useState(false);
  const [leave, setLeave] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const seenGroups = useRef<Set<string> | null>(null);
  const anchor = useRef<{ height: number; top: number } | null>(null);
  const nearBottom = useRef(true);
  const handledTarget = useRef<string | null>(null);
  const attemptedRead = useRef(0);
  const typing = useTypingStore((state) => state.byConversation[id]);
  const receipts = useReceiptStore((state) => state.byConversation[id]);
  const send = useSendMessage(id, user);
  const edit = useEditMessage(id);
  const remove = useDeleteMessage(id);
  const upload = useUploadAttachment(id);
  const { mutate: signal } = useTypingSignal(id);
  const { mutate: mark } = useMarkRead(id);
  const reaction = useToggleReaction(id);
  const bookmark = useToggleBookmark(id);
  const pin = useTogglePin(id);
  const pinned = usePinned(id);
  const state = useConversationState(id);
  const contacts = useContacts(adding);
  const add = useAddMember(id);
  const removeMember = useRemoveMember(id);
  const report = useReport();
  const isGroup = conversation.type === "group";
  const canModerate = user.is_moderator || ["owner", "admin"].includes(conversation.role ?? "");
  const pinnedIds = new Set(pinned.data?.data.map((item) => item.message.id));
  const reportError = (error: unknown) => toast.error(messageOf(error));
  const mutationOptions = { onError: reportError };
  const newest = messages.slice().reverse().find((message) => !message.id.startsWith("local-"))?.seq ?? 0;

  useEffect(() => {
    useActiveChat.getState().set(id);
    return () => useActiveChat.getState().set(null);
  }, [id]);

  useEffect(() => {
    function read() {
      if (document.hidden || newest <= Math.max(attemptedRead.current, conversation.last_read_seq)) return;
      attemptedRead.current = newest;
      mark(newest, { onError: () => { if (attemptedRead.current === newest) attemptedRead.current = 0; } });
    }
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [newest, mark, conversation.last_read_seq]);

  useBrowserLayoutEffect(() => {
    const element = scroll.current;
    if (!element) return;
    if (anchor.current) {
      element.scrollTop = anchor.current.top + element.scrollHeight - anchor.current.height;
      anchor.current = null;
    } else if ((!target || handledTarget.current === target) && nearBottom.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages, target]);

  // Only groups that arrive after the first paint move. The initial history is
  // left alone so the scroll anchor lands exactly where it was measured.
  useEffect(() => {
    const element = scroll.current;
    if (!element) return;
    const nodes = Array.from(element.querySelectorAll<HTMLElement>("[data-group-key]"));
    const keys = nodes.map((node) => node.dataset.groupKey ?? "");
    if (!seenGroups.current) {
      seenGroups.current = new Set(keys);
      return;
    }
    const fresh = nodes.filter((_, index) => !seenGroups.current?.has(keys[index]));
    for (const key of keys) seenGroups.current.add(key);
    if (fresh.length > 0) revealBatch(fresh, { y: 8, maxStagger: 0.04 });
  }, [messages]);

  useEffect(() => {
    if (!target) { handledTarget.current = null; return; }
    if (handledTarget.current === target) return;
    const node = document.getElementById("message-" + target);
    if (node) {
      handledTarget.current = target;
      node.scrollIntoView({ block: "center" });
      setHighlight(target);
    } else if (pages.hasNextPage && !pages.isFetching && !pages.isFetchNextPageError) {
      void pages.fetchNextPage({ cancelRefetch: false });
    }
  }, [target, messages, pages.hasNextPage, pages.isFetching, pages.isFetchNextPageError, pages.fetchNextPage]);

  useEffect(() => {
    if (!highlight) return;
    const timer = window.setTimeout(() => setHighlight(null), 2600);
    return () => window.clearTimeout(timer);
  }, [highlight]);

  const groups: { day?: string; messages: Message[] }[] = [];
  let previous: Message | undefined;
  for (const message of messages) {
    const date = new Date(message.created_at);
    const newDay = previous === undefined || new Date(previous.created_at).toDateString() !== date.toDateString();
    if (!previous || newDay || previous.sender_id !== message.sender_id ||
        +date - Date.parse(previous.created_at) > 300_000) {
      groups.push({ day: newDay ? dayLabel(message.created_at) : undefined, messages: [] });
    }
    groups.at(-1)?.messages.push(message);
    previous = message;
  }

  function loadOlder() {
    const element = scroll.current;
    if (!element || anchor.current || !pages.hasNextPage || pages.isFetching) return;
    anchor.current = { height: element.scrollHeight, top: element.scrollTop };
    void pages.fetchNextPage({ cancelRefetch: false }).then((result) => {
      if (result.isFetchNextPageError) anchor.current = null;
    });
  }

  const actions: MessageActions = {
    onReact: (message, emoji) => reaction.mutate({ messageId: message.id, emoji }, mutationOptions),
    onTogglePin: (message) => pin.mutate(message.id, mutationOptions),
    onToggleBookmark: (message) => bookmark.mutate(message.id, mutationOptions),
    onReply: (message) => { setEditing(null); setReply(message); },
    onEdit: (message) => { setReply(null); setEditing(message); },
    onDelete: setDeleting,
    onReport: setReporting,
  };

  function detailPanel(close: () => void) {
    return <DetailsPanel conversation={conversation} me={user} onClose={close}
      onTogglePin={() => state.mutate({ pinned: !conversation.pinned_at }, mutationOptions)}
      onToggleArchive={() => state.mutate({ archived: !conversation.archived_at }, mutationOptions)}
      onToggleMute={() => state.mutate({
        muted_until: conversation.muted_until && Date.parse(conversation.muted_until) > Date.now()
          ? null : new Date(Date.now() + 86_400_000).toISOString(),
      }, mutationOptions)}
      onAddMember={isGroup && ["owner", "admin"].includes(conversation.role ?? "") ? () => setAdding(true) : undefined}
      onRemoveMember={(member) => removeMember.mutate(member, mutationOptions)}
      onLeave={isGroup ? () => setLeave(true) : undefined}
      onReport={conversation.dm_partner ? () => setReporting("partner") : undefined} />;
  }

  const headerSubtitle = isGroup
    ? `${conversation.members?.length ?? 0} thành viên`
    : conversation.dm_partner?.is_online
      ? "Đang hoạt động"
      : "Ngoại tuyến";

  return <div className="flex min-h-0 flex-1 bg-canvas">
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex min-h-16 items-center gap-2.5 border-b border-line bg-canvas px-4">
        <Link to="/app" aria-label="Về hộp thư" className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-muted transition-colors duration-140 hover:bg-elevated hover:text-ink md:hidden">
          <ArrowLeft size={20} />
        </Link>
        <Avatar
          name={conversationTitle(conversation)}
          src={isGroup ? conversation.avatar_url : conversation.dm_partner?.avatar_url}
          size="sm"
          square={isGroup}
          online={!isGroup && Boolean(conversation.dm_partner?.is_online)}
        />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] text-ink">
            {conversationTitle(conversation)}
          </h1>
          <p className="mt-0.5 truncate text-[12px] leading-none text-muted">{headerSubtitle}</p>
        </div>
        <IconButton label="Thông tin hội thoại" aria-pressed={details} onClick={() => {
          if (matchMedia("(min-width: 1280px)").matches) setDetails((open) => !open);
          else setDrawer(true);
        }}><Info size={19} /></IconButton>
      </header>
      {pinned.data?.data[0] && <Link to={"?message=" + pinned.data.data[0].message.id}
        preventScrollReset className="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2 text-[12.5px] font-medium text-accent transition-colors duration-140 hover:bg-elevated">
        <Pin size={13} className="shrink-0" aria-hidden="true" />
        <span className="truncate">Tin đã ghim · {pinned.data.data[0].message.body ?? "Tệp đính kèm"}</span>
      </Link>}
      <div ref={scroll} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [overflow-anchor:none]"
        onScroll={() => {
          const element = scroll.current;
          if (!element) return;
          nearBottom.current = element.scrollHeight - element.clientHeight - element.scrollTop < 100;
          if (element.scrollTop < 100 && !pages.isFetchNextPageError) loadOlder();
        }}>
        <div className="mx-auto w-full max-w-[60rem]">
          {pages.hasNextPage && <div className="mb-3 text-center"><Button variant="ghost" size="sm"
            loading={pages.isFetchingNextPage} onClick={loadOlder}>Tải tin cũ hơn</Button></div>}
          {pages.isError && <ErrorState description={messageOf(pages.error)} onRetry={() => void pages.refetch()} />}
          {target && !pages.hasNextPage && !messages.some((message) => message.id === target) &&
            <p role="status" className="mb-4 text-center text-sm text-muted">Không tìm thấy tin nhắn này.</p>}
          {!messages.length && (
            <EmptyState
              icon={<MessageSquare />}
              title="Bắt đầu cuộc trò chuyện"
              description={
                isGroup
                  ? "Gửi tin nhắn đầu tiên để mọi người trong nhóm cùng vào."
                  : "Gửi lời chào để mở đầu câu chuyện."
              }
              className="py-24"
            />
          )}
          {groups.map((group) => {
            const first = group.messages[0];
            const last = group.messages.at(-1) ?? first;
            return <Fragment key={first.client_id ?? first.id}>
              {group.day && <DayDivider label={group.day} />}
              <MessageGroup messages={group.messages} mine={first.sender_id === user.id} isGroup={isGroup}
                senderName={first.sender?.display_name} pinnedIds={pinnedIds} canModerate={canModerate}
                highlightedId={highlight} actions={actions}
                read={Object.entries(receipts ?? {}).some(([member, seq]) => member !== user.id && seq >= last.seq)} />
            </Fragment>;
          })}
        </div>
      </div>
      <TypingIndicator names={Object.values(typing ?? {}).map((item) => item.display_name)} />
      <Composer replyTo={reply} editing={editing} maxBytes={app.max_upload_bytes}
        onCancelReply={() => setReply(null)} onCancelEdit={() => setEditing(null)}
        onTyping={signal} onUpload={upload.mutateAsync}
        onSubmit={async (input) => {
          nearBottom.current = true;
          await send.mutateAsync({ ...input, reply_to_id: reply?.id, reply_preview: reply });
          setReply(null);
        }}
        onSubmitEdit={async (body) => {
          if (!editing) return;
          await edit.mutateAsync({ body, messageId: editing.id });
          setEditing(null);
        }} />
    </div>
    {details && <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-line bg-surface xl:block">
      {detailPanel(() => setDetails(false))}
    </aside>}
    <Drawer open={drawer} onOpenChange={setDrawer} title="Thông tin hội thoại" className="xl:hidden">
      {drawer && detailPanel(() => setDrawer(false))}
    </Drawer>
    <ConfirmDialog open={Boolean(deleting)} onOpenChange={(open) => { if (!open) setDeleting(null); }}
      title="Xóa tin nhắn?"
      description="Tin nhắn sẽ bị xóa khỏi cuộc trò chuyện."
      danger confirmLabel="Xóa tin nhắn" onConfirm={async () => {
        if (!deleting) return;
        try {
          await remove.mutateAsync(deleting.id);
          setDeleting(null);
        } catch (error) { reportError(error); }
      }} />
    <ConfirmDialog open={leave} onOpenChange={setLeave} title="Rời nhóm?" danger confirmLabel="Rời nhóm"
      onConfirm={async () => {
        try {
          await api("/api/v1/conversations/" + id, { method: "DELETE" });
          await client.invalidateQueries({ queryKey: keys.conversations });
          window.location.assign("/app");
        } catch (error) { reportError(error); }
      }} />
    <Modal open={adding} onOpenChange={setAdding} title="Thêm thành viên">
      {contacts.data?.friends.filter((friend) => !conversation.members?.some((member) => member.id === friend.id))
        .map((friend) => <Button className="mb-2 flex" variant="secondary" key={friend.id}
          onClick={() => add.mutate(friend.id, { ...mutationOptions, onSuccess: () => setAdding(false) })}>
          {friend.display_name}
        </Button>)}
    </Modal>
    <Modal open={Boolean(reporting)} onOpenChange={(open) => { if (!open) setReporting(null); }} title="Gửi báo cáo">
      <form className="grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const reason = String(form.get("reason") ?? "");
        const details = String(form.get("details") ?? "").trim();
        if (!reason || !reporting) return;
        const target = reporting === "partner" ? { target_user_id: conversation.dm_partner?.id } : { message_id: reporting.id };
        report.mutate({ reason, details, ...target }, { ...mutationOptions, onSuccess: () => {
          toast.success("Đã gửi báo cáo.");
          setReporting(null);
        } });
      }}>
        <Field label="Lý do báo cáo" htmlFor="report-reason">
          <select id="report-reason" name="reason" required defaultValue="" className="field">
            <option value="" disabled>Chọn lý do</option>
            <option value="spam">Tin rác</option><option value="harassment">Quấy rối</option>
            <option value="hate">Kích động thù ghét</option><option value="violence">Bạo lực</option>
            <option value="nudity">Nội dung khỏa thân</option><option value="scam">Lừa đảo</option>
            <option value="other">Lý do khác</option>
          </select>
        </Field>
        <Field label="Mô tả thêm" htmlFor="report-details">
          <Textarea id="report-details" name="details" maxLength={2000} />
        </Field>
        <Button type="submit" loading={report.isPending}>Gửi báo cáo</Button>
      </form>
    </Modal>
  </div>;
}

export function ErrorBoundary() {
  return <ErrorState title="Không thể mở cuộc trò chuyện"
    description="Hội thoại có thể đã bị xóa hoặc bạn không có quyền truy cập." />;
}
