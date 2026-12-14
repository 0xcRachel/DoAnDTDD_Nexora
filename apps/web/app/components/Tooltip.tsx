import * as RadixTooltip from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

/**
 * Single wrapper that owns its provider: every tooltip on a screen shares one
 * delay, and no page can forget to mount the provider.
 */
export function Tooltip({
  label,
  children,
  side = "top",
  sideOffset = 6,
  className,
  asChild = true,
}: {
  label: ReactNode;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  sideOffset?: number;
  className?: string;
  asChild?: boolean;
}) {
  return (
    <RadixTooltip.Provider delayDuration={350} skipDelayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild={asChild}>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            sideOffset={sideOffset}
            className={cn(
              "z-[70] max-w-[240px] animate-fade-in rounded-sm bg-ink px-2 py-1.5 text-[12px] font-medium leading-snug text-canvas shadow-float",
              className,
            )}
          >
            {label}
            <RadixTooltip.Arrow className="fill-ink" width={9} height={4} />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
