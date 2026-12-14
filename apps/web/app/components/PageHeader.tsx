import { Link } from "@remix-run/react";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

const widths = {
  page: "max-w-page",
  wide: "max-w-[76rem]",
} as const;

export type PageWidth = keyof typeof widths;

/**
 * Header for the secondary screens (contacts, groups, saved, settings). The
 * header and the body share one container, so the title always sits on the same
 * left edge as the content below it. On phones the shell hides the rail, so
 * every secondary page carries its own back affordance.
 */
export function PageHeader({
  title,
  description,
  actions,
  backTo = "/app",
  backLabel = "Hộp thư",
  children,
  className,
  width = "page",
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  backTo?: string;
  backLabel?: string;
  children?: ReactNode;
  className?: string;
  width?: PageWidth;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur-md">
      <div
        className={cn(
          "mx-auto flex w-full items-start gap-3 px-6 pb-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-8 md:pb-5 md:pt-5",
          widths[width],
          className,
        )}
      >
        <Link
          to={backTo}
          className="-ml-1.5 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-muted transition-colors duration-140 ease-editorial hover:bg-elevated hover:text-ink md:hidden"
          aria-label={`Quay lại ${backLabel}`}
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[26px]">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 max-w-prose text-caption leading-relaxed text-muted">{description}</p>
          ) : null}
        </div>

        {actions ? <div className="flex shrink-0 items-center gap-2 pt-0.5">{actions}</div> : null}
      </div>
      {children ? (
        <div className={cn("mx-auto w-full px-6 pb-4 md:px-8", widths[width])}>{children}</div>
      ) : null}
    </header>
  );
}

/** The body of a secondary screen: one container, the same edges as its header. */
export function PageShell({
  children,
  className,
  width = "page",
}: {
  children: ReactNode;
  className?: string;
  width?: PageWidth;
}) {
  return (
    <div className={cn("mx-auto w-full px-6 py-6 md:px-8 md:py-8", widths[width], className)}>
      {children}
    </div>
  );
}
