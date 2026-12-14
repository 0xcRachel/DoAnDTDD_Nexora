import { cn } from "~/lib/utils";

/**
 * Three-dot typing bubble. The label lives outside the animation so screen
 * readers get a stable sentence instead of a pulsating element.
 */
export function TypingIndicator({ names, className }: { names: string[]; className?: string }) {
  if (names.length === 0) return null;

  const label =
    names.length === 1
      ? `${names[0]} đang nhập…`
      : names.length === 2
        ? `${names[0]} và ${names[1]} đang nhập…`
        : `${names[0]} và ${names.length - 1} người khác đang nhập…`;

  return (
    <div className={cn("flex items-center gap-2 px-1", className)} aria-live="polite">
      <span className="flex h-6 items-center gap-1 rounded-full bg-elevated px-2.5" aria-hidden="true">
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-muted" />
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-muted [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-muted [animation-delay:300ms]" />
      </span>
      <span className="truncate text-[12px] text-muted">{label}</span>
    </div>
  );
}
