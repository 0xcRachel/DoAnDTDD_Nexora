import { SmilePlus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🎉", "🔥", "🙏"] as const;

/**
 * Small reaction picker. It is a plain popover (Radix Popover is not a
 * dependency) with outside-click and Escape handling, and it renders as a
 * disclosure so keyboard users can reach it.
 */
export function EmojiPicker({
  onSelect,
  label = "Bày tỏ cảm xúc",
  align = "end",
  side = "top",
  trigger,
  className,
  disabled,
}: {
  onSelect: (emoji: string) => void;
  label?: string;
  align?: "start" | "end";
  side?: "top" | "bottom";
  trigger?: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-full text-muted",
          "transition-colors duration-140 ease-editorial hover:bg-elevated hover:text-ink",
          "focus-visible:opacity-100 disabled:pointer-events-none disabled:opacity-40",
          trigger ? null : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
        )}
      >
        {trigger ?? <SmilePlus className="h-[15px] w-[15px]" />}
      </button>

      {open ? (
        <div
          id={panelId}
          role="group"
          aria-label={label}
          className={cn(
            "absolute z-50 grid w-[232px] grid-cols-4 gap-1 rounded-lg border border-line bg-surface p-2 shadow-pop",
            side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onSelect(emoji);
                setOpen(false);
              }}
              className="flex h-11 items-center justify-center rounded text-[22px] leading-none transition-colors duration-140 ease-editorial hover:bg-elevated focus-visible:bg-elevated"
              aria-label={`Thả ${emoji}`}
            >
              <span aria-hidden="true">{emoji}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
