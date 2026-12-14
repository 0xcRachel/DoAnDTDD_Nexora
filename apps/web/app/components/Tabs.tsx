import * as RadixTabs from "@radix-ui/react-tabs";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export interface TabItem {
  value: string;
  label: ReactNode;
  badge?: number;
  icon?: ReactNode;
  disabled?: boolean;
}

export function Tabs({
  value,
  onValueChange,
  items,
  children,
  className,
  listClassName,
}: {
  value: string;
  onValueChange: (value: string) => void;
  items: TabItem[];
  children?: ReactNode;
  className?: string;
  listClassName?: string;
}) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange} className={className}>
      <RadixTabs.List
        className={cn("flex items-center gap-1 border-b border-line px-1", listClassName)}
        aria-label="Bộ lọc"
      >
        {items.map((item) => (
          <RadixTabs.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className={cn(
              "relative -mb-px flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-[13px] font-medium text-muted",
              "transition-colors duration-150 ease-editorial hover:text-ink",
              "data-[state=active]:border-accent data-[state=active]:text-ink",
              "disabled:pointer-events-none disabled:opacity-40",
            )}
          >
            {item.icon ? <span className="[&>svg]:h-4 [&>svg]:w-4">{item.icon}</span> : null}
            {item.label}
            {typeof item.badge === "number" && item.badge > 0 ? (
              <span className="rounded-sm bg-accent px-1 text-[10px] font-bold leading-4 text-accent-ink">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            ) : null}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {children}
    </RadixTabs.Root>
  );
}

export const TabPanel = RadixTabs.Content;
