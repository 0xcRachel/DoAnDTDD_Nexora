import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

type BadgeVariant = "neutral" | "accent" | "success" | "danger" | "outline";

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-elevated text-muted",
  accent: "bg-accent-soft text-accent",
  success: "bg-success/[0.12] text-success",
  danger: "bg-danger/[0.10] text-danger",
  outline: "border border-line text-muted",
};

export function Badge({
  children,
  variant = "neutral",
  className,
  title,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-xs px-1.5 py-[3px] text-[11px] font-medium leading-none",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export type PresenceState = "online" | "away" | "busy" | "offline";

const presenceColor: Record<PresenceState, string> = {
  online: "bg-success",
  away: "bg-warn",
  busy: "bg-danger",
  offline: "bg-faint/60",
};

const presenceLabel: Record<PresenceState, string> = {
  online: "Đang hoạt động",
  away: "Vắng mặt",
  busy: "Bận",
  offline: "Ngoại tuyến",
};

export function PresenceDot({
  state,
  className,
  withLabel = false,
}: {
  state: PresenceState;
  className?: string;
  withLabel?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={cn("h-2 w-2 shrink-0 rounded-full", presenceColor[state])} aria-hidden="true" />
      {withLabel ? <span className="text-[12px] text-muted">{presenceLabel[state]}</span> : null}
      <span className="sr-only">{presenceLabel[state]}</span>
    </span>
  );
}
