import * as RadixDialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Download, ExternalLink, X } from "lucide-react";
import { type RefObject, useCallback, useEffect, useState } from "react";

import type { Attachment } from "~/lib/types";
import { cn } from "~/lib/utils";

/**
 * Full-screen image viewer. Chat images open here instead of navigating away,
 * so the thread stays in place. Escape closes, arrows step through the images
 * attached to the same message, and the original file is one click away for
 * saving or opening in a new tab.
 */
export function ImageLightbox({
  images,
  index,
  onIndexChange,
  onClose,
  returnFocusTo,
}: {
  images: Attachment[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Thumbnail that opened the viewer; focus goes back there once it closes. */
  returnFocusTo?: RefObject<HTMLElement | null>;
}) {
  const [loaded, setLoaded] = useState(false);
  const open = index !== null;
  const current = index !== null ? images[index] : undefined;
  const canStep = images.length > 1;

  useEffect(() => {
    setLoaded(false);
  }, [index]);

  // Warm the neighbours so stepping through a gallery never shows a blank frame.
  useEffect(() => {
    if (index === null) return;
    for (const offset of [-1, 1]) {
      const neighbour = images[index + offset];
      if (!neighbour) continue;
      const preload = new window.Image();
      preload.src = neighbour.url;
    }
  }, [images, index]);

  const step = useCallback(
    (direction: 1 | -1) => {
      if (index === null || images.length < 2) return;
      onIndexChange((index + direction + images.length) % images.length);
    },
    [images.length, index, onIndexChange],
  );

  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-[70] bg-[hsl(220_10%_6%/0.94)] backdrop-blur-[6px] data-[state=open]:animate-fade-in" />
        <RadixDialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            const target = returnFocusTo?.current;
            // Nothing focused it on open (a plain click can skip focus), so let
            // Radix fall back to its own handling instead of stealing focus.
            if (!target || !document.contains(target)) return;
            event.preventDefault();
            target.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              step(1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              step(-1);
            }
          }}
          className="fixed inset-0 z-[70] flex flex-col focus:outline-none"
        >
          <header className="flex items-start justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="min-w-0 pt-1">
              <RadixDialog.Title className="truncate text-[13.5px] font-medium text-white/90">
                {current?.original_name ?? "Ảnh"}
              </RadixDialog.Title>
              {canStep && index !== null ? (
                <p className="mt-0.5 text-[12px] tabular-nums text-white/45">
                  {index + 1} / {images.length}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {current ? (
                <>
                  <a
                    href={current.url}
                    download={current.original_name}
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-[12.5px] font-medium text-white/70 transition-colors duration-140 hover:bg-white/10 hover:text-white"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Tải xuống</span>
                  </a>
                  <a
                    href={current.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-[12.5px] font-medium text-white/70 transition-colors duration-140 hover:bg-white/10 hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Tab mới</span>
                  </a>
                </>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng ảnh"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-white/70 transition-colors duration-140 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
          </header>

          <div
            onClick={(event) => {
              if (event.target === event.currentTarget) onClose();
            }}
            className="relative flex min-h-0 flex-1 cursor-zoom-out items-center justify-center px-4 pb-4 sm:px-16 sm:pb-8"
          >
            {canStep ? (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Ảnh trước"
                  className="absolute left-2 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors duration-140 hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Ảnh sau"
                  className="absolute right-2 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors duration-140 hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}

            {current ? (
              <img
                key={current.id}
                src={current.url}
                alt={current.original_name}
                onLoad={() => setLoaded(true)}
                onClick={(event) => event.stopPropagation()}
                className={cn(
                  "max-h-full max-w-full rounded-sm object-contain shadow-[0_18px_60px_hsl(0_0%_0%/0.55)]",
                  "transition-opacity duration-200 ease-editorial",
                  loaded ? "opacity-100" : "opacity-0",
                )}
              />
            ) : null}

            {!loaded && current ? (
              <span
                aria-hidden="true"
                className="absolute h-6 w-6 animate-spin rounded-full border-2 border-white/25 border-t-white/70"
              />
            ) : null}
          </div>

          <footer className="hidden items-center justify-center gap-1.5 pb-5 text-[11.5px] text-white/55 sm:flex">
            {canStep ? (
              <>
                <kbd className="rounded-xs border border-white/25 px-1.5 py-0.5 font-sans text-[10.5px]">←</kbd>
                <kbd className="rounded-xs border border-white/25 px-1.5 py-0.5 font-sans text-[10.5px]">→</kbd>
                <span>để chuyển ảnh</span>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <kbd className="rounded-xs border border-white/25 px-1.5 py-0.5 font-sans text-[10.5px]">Esc</kbd>
            <span>để đóng</span>
          </footer>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
