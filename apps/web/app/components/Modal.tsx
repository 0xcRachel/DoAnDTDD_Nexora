import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/**
 * Radix dialog with the house surface, focus trap and escape handling.
 * Dialog chrome is a fixed head and foot around a single scrolling body, so a
 * long form never pushes its own submit button past the viewport.
 */
export function Modal({ open, onOpenChange, title, description, children, footer, className }: ModalProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-scrim/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <RadixDialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-3rem)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2",
            "flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-pop",
            "overlay-center focus:outline-none",
            className,
          )}
        >
          <div className={cn("flex items-start justify-between gap-4 px-5 py-4", children != null && "border-b border-line")}>
            <div className="min-w-0">
              <RadixDialog.Title className="font-display text-[15.5px] font-semibold tracking-[-0.01em] text-ink">
                {title}
              </RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="mt-1 text-caption leading-relaxed text-muted">
                  {description}
                </RadixDialog.Description>
              ) : null}
            </div>
            <RadixDialog.Close
              className="-mr-1.5 -mt-1 rounded-sm p-1.5 text-faint transition-colors duration-140 ease-editorial hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </RadixDialog.Close>
          </div>

          {children != null && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>}

          {footer ? (
            <div className="flex items-center justify-end gap-2 border-t border-line bg-surface px-5 py-3">
              {footer}
            </div>
          ) : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;
