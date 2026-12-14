import {
  Archive,
  BellOff,
  BellRing,
  Flag,
  LogOut,
  Pin,
  PinOff,
  UserPlus,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

import { Avatar } from "~/components/Avatar";
import { Badge, PresenceDot } from "~/components/Badge";
import { Button, IconButton } from "~/components/Button";
import { MemberList } from "~/components/MemberList";
import type { Conversation, ConversationMember, Me } from "~/lib/types";
import { clockTime, cn, lastSeenLabel } from "~/lib/utils";

function ActionRow({
  icon,
  label,
  description,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  description?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded px-2 py-2 text-left",
        "transition-colors duration-140 ease-editorial hover:bg-elevated",
        "disabled:pointer-events-none disabled:opacity-50",
      )}
    >
      <span className={cn("[&>svg]:h-4 [&>svg]:w-4", danger ? "text-danger" : "text-muted")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[13px] font-medium", danger ? "text-danger" : "text-ink")}>
          {label}
        </span>
        {description ? <span className="block truncate text-[11.5px] text-muted">{description}</span> : null}
      </span>
    </button>
  );
}

/**
 * Right-hand details column: conversation facts, member roster and the
 * per-user conversation controls. Rendered as a column on wide screens and as a
 * drawer on tablets by the shell.
 */
export function DetailsPanel({
  conversation,
  me,
  onClose,
  onTogglePin,
  onToggleArchive,
  onToggleMute,
  onAddMember,
  onRemoveMember,
  onLeave,
  onReport,
  className,
}: {
  conversation: Conversation;
  me: Me;
  onClose?: () => void;
  onTogglePin?: () => void;
  onToggleArchive?: () => void;
  onToggleMute?: () => void;
  onAddMember?: () => void;
  onRemoveMember?: (userId: string) => void;
  onLeave?: () => void;
  onReport?: () => void;
  className?: string;
}) {
  const isGroup = conversation.type === "group";
  const partner = conversation.dm_partner;
  const pinned = Boolean(conversation.pinned_at);
  const archived = Boolean(conversation.archived_at);
  const muted = conversation.muted_until ? new Date(conversation.muted_until) > new Date() : false;
  const members: ConversationMember[] = conversation.members ?? [];
  const canManage = conversation.role === "owner" || conversation.role === "admin";

  const title = isGroup
    ? (conversation.title ?? "Nhóm chưa đặt tên")
    : (partner?.display_name ?? conversation.title ?? "Tin nhắn riêng");

  return (
    <aside
      className={cn("flex min-h-0 w-full flex-col border-l border-line bg-surface", className)}
      aria-label="Thông tin cuộc trò chuyện"
    >
      <header className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">Thông tin</h2>
        {onClose ? <IconButton label="Đóng thông tin" variant="ghost" size="sm" onClick={onClose}><X className="h-4 w-4" /></IconButton> : null}
      </header>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-5">
        <div className="flex flex-col items-center text-center">
          <Avatar
            name={title}
            src={isGroup ? conversation.avatar_url : partner?.avatar_url}
            size="xl"
            square={isGroup}
            online={!isGroup && Boolean(partner?.is_online)}
          />
          <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.015em] text-ink">{title}</h3>

          {isGroup ? (
            <p className="mt-0.5 text-[12px] text-muted">
              {conversation.member_count ?? members.length} thành viên
            </p>
          ) : partner ? (
            <p className="mt-0.5 text-[12px] text-muted">@{partner.username}</p>
          ) : null}

          {!isGroup && partner ? (
            <div className="mt-2">
              <PresenceDot state={partner.is_online ? "online" : "offline"} withLabel />
              <p className="mt-1 text-[11.5px] text-muted">{lastSeenLabel(partner.last_seen_at)}</p>
            </div>
          ) : null}

          {!isGroup && partner?.bio ? (
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{partner.bio}</p>
          ) : null}
        </div>

        <div className="mt-6 space-y-0.5 border-t border-line pt-3">
          <ActionRow
            icon={pinned ? <PinOff /> : <Pin />}
            label={pinned ? "Bỏ ghim hội thoại" : "Ghim hội thoại"}
            description={pinned ? "Đang nằm đầu hộp thư" : "Đưa lên đầu hộp thư"}
            onClick={onTogglePin}
          />
          <ActionRow
            icon={archived ? <Archive /> : <Archive />}
            label={archived ? "Bỏ lưu trữ" : "Lưu trữ hội thoại"}
            description={archived ? "Đưa trở lại hộp thư" : "Ẩn khỏi hộp thư, vẫn tìm lại được"}
            onClick={onToggleArchive}
          />
          <ActionRow
            icon={muted ? <BellRing /> : <BellOff />}
            label={muted ? "Bật thông báo" : "Tắt thông báo"}
            description={muted ? "Nhận thông báo trở lại" : "Tắt tiếng cho hội thoại này"}
            onClick={onToggleMute}
          />
          {onReport ? (
            <ActionRow
              icon={<Flag />}
              label={isGroup ? "Báo cáo nhóm" : "Báo cáo người dùng"}
              danger
              onClick={onReport}
            />
          ) : null}
        </div>

        {isGroup ? (
          <section className="mt-6 border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between px-1">
              <h4 className="text-meta font-medium text-muted">Thành viên</h4>
              {onAddMember ? (
                <Button variant="ghost" size="sm" onClick={onAddMember} className="h-7 px-2">
                  <UserPlus className="h-3.5 w-3.5" />
                  Thêm
                </Button>
              ) : null}
            </div>

            <MemberList
              members={members}
              meId={me.id}
              myRole={conversation.role}
              onRemoveMember={canManage ? onRemoveMember : undefined}
            />

            {onLeave ? (
              <Button
                variant="ghost"
                size="sm"
                className="mt-4 w-full justify-start px-2 text-danger hover:bg-danger/[0.08] hover:text-danger"
                onClick={onLeave}
              >
                <LogOut className="h-3.5 w-3.5" />
                Rời nhóm
              </Button>
            ) : null}
          </section>
        ) : null}

        <p className="mt-6 border-t border-line pt-3 text-[11px] text-muted">
          Bắt đầu lúc {clockTime(conversation.created_at) || "không rõ"}
          {conversation.muted_until ? (
            <>
              {" · "}
              <Badge variant="neutral">Tắt thông báo</Badge>
            </>
          ) : null}
        </p>
      </div>
    </aside>
  );
}
