import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

import { useToastStore, type ToastVariant } from "~/lib/toast";
import { cn } from "~/lib/utils";

const icons: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const tones: Record<ToastVariant, string> = {
  success: "text-success",
  error: "text-danger",
  info: "text-accent",
};

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      role="status"
      aria-live="polite"
    >
      {toasts.map((item) => {
        const Icon = icons[item.variant];
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex w-full max-w-sm animate-rise-in items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-pop"
          >
            <Icon className={cn("mt-0.5 h-[18px] w-[18px] shrink-0", tones[item.variant])} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-ink">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{item.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="rounded p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
              aria-label="Đóng thông báo"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
