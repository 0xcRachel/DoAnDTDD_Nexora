import { cn } from "~/lib/utils";

/**
 * Reactions under a message. Only reactions reported by the API are shown, so
 * the bar never invents engagement. Clicking a chip toggles the viewer's own
 * reaction for that emoji.
 */
export function ReactionBar({
  reactions,
  myReactions,
  onToggle,
  disabled,
  className,
}: {
  reactions: { emoji: string; count: number; user_ids: string[] }[];
  myReactions: string[];
  onToggle: (emoji: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  if (reactions.length === 0) return null;

  return (
    <div className={cn("mt-1 flex flex-wrap items-center gap-1", className)}>
      {reactions.map((reaction) => {
        const mine = myReactions.includes(reaction.emoji);
        return (
          <button
            key={reaction.emoji}
            type="button"
            onClick={() => onToggle(reaction.emoji)}
            disabled={disabled}
            aria-pressed={mine}
            aria-label={`${reaction.emoji} ${reaction.count} người`}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11.5px] font-semibold leading-none",
              "transition-[background-color,border-color,color,transform] duration-140 ease-editorial",
              "active:scale-[0.96] disabled:pointer-events-none disabled:opacity-60",
              mine
                ? "border-accent/45 bg-accent-soft text-accent"
                : "border-line bg-surface text-muted hover:border-line-strong hover:bg-elevated hover:text-ink",
            )}
          >
            <span className="text-[13px]" aria-hidden="true">
              {reaction.emoji}
            </span>
            <span className="tabular-nums">{reaction.count}</span>
          </button>
        );
      })}
    </div>
  );
}
