import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  checked?: boolean;
  separatorBefore?: boolean;
}

export interface MenuProps {
  trigger: ReactNode;
  items: MenuItem[];
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  label?: string;
}

export function Menu({ trigger, items, align = "end", side = "bottom", label }: MenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side={side}
          align={align}
          sideOffset={6}
          className="z-[60] min-w-[204px] animate-rise-in rounded-md border border-line bg-surface p-1 shadow-pop"
        >
          {label ? (
            <DropdownMenu.Label className="px-2.5 pb-1 pt-1.5 text-meta font-medium text-faint">
              {label}
            </DropdownMenu.Label>
          ) : null}
          {items.map((item) => (
            <div key={item.label}>
              {item.separatorBefore ? <DropdownMenu.Separator className="my-1 h-px bg-line" /> : null}
              <DropdownMenu.Item
                disabled={item.disabled}
                onSelect={(event) => {
                  event.preventDefault();
                  item.onSelect();
                }}
                className={cn(
                  "flex cursor-pointer select-none items-center gap-2.5 rounded-sm px-2.5 py-2 text-[13px] outline-none",
                  "transition-colors duration-140 ease-editorial data-[highlighted]:bg-elevated data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
                  item.danger ? "text-danger" : "text-ink",
                )}
              >
                {item.icon ? <span className="text-muted [&>svg]:h-4 [&>svg]:w-4">{item.icon}</span> : null}
                <span className="flex-1 truncate">{item.label}</span>
                {item.checked ? <Check className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" /> : null}
              </DropdownMenu.Item>
            </div>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
