import { MessageBubble } from "~/components/MessageBubble";
import type { Message } from "~/lib/types";
import { cn } from "~/lib/utils";

export interface MessageActions {
  onReact: (message: Message, emoji: string) => void;
  onReply?: (message: Message) => void;
  onTogglePin?: (message: Message) => void;
  onToggleBookmark?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (message: Message) => void;
  onReport?: (message: Message) => void;
  onRetry?: (message: Message) => void;
}

/**
 * Adjacent messages from one sender within a short window share an avatar and a
 * single sender label. Deleted messages stay in the stream as tombstones so
 * replies keep their anchor.
 */
export function MessageGroup({
  messages,
  mine,
  isGroup,
  senderName,
  read,
  pinnedIds,
  canModerate,
  actions,
  highlightedId,
  className,
}: {
  messages: Message[];
  mine: boolean;
  isGroup: boolean;
  senderName?: string;
  read?: boolean;
  pinnedIds?: Set<string>;
  canModerate?: boolean;
  actions: MessageActions;
  highlightedId?: string | null;
  className?: string;
}) {
  if (messages.length === 0) return null;

  return (
    <div data-group-key={messages[0].client_id ?? messages[0].id} className={cn("mb-1.5 flex flex-col gap-1", className)}>
      {messages.map((message, index) => (
        <div key={message.client_id ?? message.id} id={"message-" + message.id}
          className={cn("rounded-lg transition-colors duration-240 ease-editorial", highlightedId === message.id && "bg-accent-soft")}>
        <MessageBubble
          message={message}
          mine={mine}
          isGroup={isGroup}
          senderName={senderName}
          showAvatar={index === 0}
          showSender={index === 0}
          read={read}
          pinned={pinnedIds?.has(message.id) ?? false}
          canModerate={canModerate}
          onReact={(emoji) => actions.onReact(message, emoji)}
          onReply={actions.onReply ? () => actions.onReply?.(message) : undefined}
          onTogglePin={actions.onTogglePin ? () => actions.onTogglePin?.(message) : undefined}
          onToggleBookmark={
            actions.onToggleBookmark ? () => actions.onToggleBookmark?.(message) : undefined
          }
          onEdit={actions.onEdit ? () => actions.onEdit?.(message) : undefined}
          onDelete={actions.onDelete ? () => actions.onDelete?.(message) : undefined}
          onReport={actions.onReport ? () => actions.onReport?.(message) : undefined}
          onRetry={actions.onRetry ? () => actions.onRetry?.(message) : undefined}
        />
        </div>
      ))}
    </div>
  );
}

/** Day divider used between message groups. */
export function DayDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-5" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-line" />
      <span className="text-[11px] font-medium text-faint">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
