import { AlertTriangle, RotateCw } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "~/components/Button";
import { cn } from "~/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon ? (
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-md border border-line bg-elevated text-muted shadow-control [&>svg]:h-5 [&>svg]:w-5">
          {icon}
        </span>
      ) : null}
      <h3 className="font-display text-[16px] font-bold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-[36ch] text-[13px] leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Không tải được nội dung",
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}
    >
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-md border border-danger/25 bg-danger/10 text-danger [&>svg]:h-5 [&>svg]:w-5">
        <AlertTriangle className="h-5 w-5" />
      </span>
      <h3 className="font-display text-[16px] font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[40ch] text-[13px] leading-relaxed text-muted">
        {description ?? "Kết nối tới máy chủ bị gián đoạn. Thử lại sau ít giây."}
      </p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          <RotateCw className="h-3.5 w-3.5" />
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}
