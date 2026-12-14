import { Monitor, Moon, Sun } from "lucide-react";

import { IconButton } from "~/components/Button";
import { Menu } from "~/components/Menu";
import { useThemeStore } from "~/lib/theme";
import { cn } from "~/lib/utils";
import type { Theme } from "~/lib/types";

const options: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Sáng", icon: Sun },
  { id: "dark", label: "Tối", icon: Moon },
  { id: "system", label: "Theo hệ thống", icon: Monitor },
];

function currentTheme(theme: Theme) {
  return options.find((option) => option.id === theme) ?? options[2];
}

/**
 * The palette switch the user actually reaches for. It lives in the rail on
 * desktop and in the account menu elsewhere; the authoritative preference is
 * still stored in settings.
 */
export function ThemeMenu({ className }: { className?: string }) {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const active = currentTheme(theme);
  const Icon = active.icon;

  return (
    <Menu
      side="right"
      align="end"
      label="Giao diện"
      trigger={
        <IconButton
          label={`Giao diện: ${active.label}`}
          size="sm"
          className={className}
          aria-haspopup="menu"
        >
          <Icon className="h-[17px] w-[17px]" />
        </IconButton>
      }
      items={options.map((option) => ({
        label: option.label,
        icon: <option.icon />,
        checked: option.id === theme,
        onSelect: () => setTheme(option.id),
      }))}
    />
  );
}

/** Three-way picker for the appearance screen. */
export function ThemeSegmented({
  className,
  onChange,
}: {
  className?: string;
  onChange?: (theme: Theme) => void;
}) {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <div className={cn("segmented w-full", className)} role="group" aria-label="Chủ đề">
      {options.map((option) => {
        const Icon = option.icon;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={theme === option.id}
            onClick={() => {
              setTheme(option.id);
              onChange?.(option.id);
            }}
            className="segmented-item flex-1"
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {option.label === "Theo hệ thống" ? "Hệ thống" : option.label}
          </button>
        );
      })}
    </div>
  );
}
