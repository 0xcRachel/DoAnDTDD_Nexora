import { UserMinus, ShieldAlert } from "lucide-react";

import { Avatar } from "~/components/Avatar";
import { Badge, PresenceDot } from "~/components/Badge";
import { Menu } from "~/components/Menu";
import type { ConversationMember } from "~/lib/types";
import { cn } from "~/lib/utils";

const roleLabel: Record<string, string> = {
  owner: "Trưởng nhóm",
  admin: "Quản trị",
  member: "Thành viên",
};

/** Group member roster with the management actions the viewer is allowed to use. */
export function MemberList({
  members,
  meId,
  myRole,
  onRemoveMember,
  onReportMember,
  className,
}: {
  members: ConversationMember[];
  meId: string;
  myRole?: string | null;
  onRemoveMember?: (userId: string) => void;
  onReportMember?: (userId: string) => void;
  className?: string;
}) {
  const canManage = myRole === "owner" || myRole === "admin";

  return (
    <ul className={cn("space-y-0.5", className)}>
      {members.map((member) => {
        const isMe = member.id === meId;
        const canRemove = Boolean(onRemoveMember) && canManage && !isMe && member.role !== "owner";

        return (
          <li
            key={member.id}
            className="group flex items-center gap-2.5 rounded px-2 py-1.5 transition-colors duration-140 ease-editorial hover:bg-elevated"
          >
            <Avatar name={member.display_name} src={member.avatar_url} size="sm" online={member.is_online} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">
                {member.display_name}
                {isMe ? <span className="ml-1 text-[11px] font-normal text-muted">(bạn)</span> : null}
              </span>
              <span className="block truncate text-[11.5px] text-muted">@{member.username}</span>
            </span>

            {member.role === "owner" || member.role === "admin" ? (
              <Badge variant="outline" className="shrink-0">
                {roleLabel[member.role] ?? member.role}
              </Badge>
            ) : (
              <PresenceDot state={member.is_online ? "online" : "offline"} />
            )}

            {canRemove || (!isMe && onReportMember) ? (
              <Menu
                align="end"
                label={`Tuỳ chọn cho ${member.display_name}`}
                trigger={
                  <button
                    type="button"
                    aria-label={`Tuỳ chọn cho ${member.display_name}`}
                    className="flex h-6 w-6 items-center justify-center rounded text-muted opacity-0 hover:bg-surface hover:text-ink group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
                  >
                    <span aria-hidden="true">⋯</span>
                  </button>
                }
                items={[
                  ...(canRemove
                    ? [
                        {
                          label: "Xoá khỏi nhóm",
                          icon: <UserMinus />,
                          danger: true,
                          onSelect: () => onRemoveMember?.(member.id),
                        },
                      ]
                    : []),
                  ...(!isMe && onReportMember
                    ? [
                        {
                          label: "Báo cáo thành viên",
                          icon: <ShieldAlert />,
                          separatorBefore: canRemove,
                          onSelect: () => onReportMember(member.id),
                        },
                      ]
                    : []),
                ]}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
