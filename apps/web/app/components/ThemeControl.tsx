import { Monitor, Moon, Sun } from "lucide-react";

import { useSession } from "~/components/Providers";
import { IconButton } from "~/components/Button";
import { Menu } from "~/components/Menu";
import { messageOf } from "~/lib/api.error";
import { useUpdateSettings } from "~/lib/hooks";
import { useThemeStore } from "~/lib/theme";
import { toast } from "~/lib/toast";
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
  const session = useSession();
  const settings = useUpdateSettings();
  const active = currentTheme(theme);
  const Icon = active.icon;

  // The account preference outlives the browser, so a switch from the rail has
  // to be written back to settings too — otherwise the next load snaps back to
  // whatever the server still holds.
  function choose(next: Theme) {
    if (next === theme) return;
    const before = theme;
    setTheme(next);
    settings.mutate(
      { theme: next },
      {
        onSuccess: ({ settings: updated }) => {
          if (session.user) session.setUser({ ...session.user, settings: updated });
        },
        onError: (error) => {
          setTheme(before, false);
          toast.error(messageOf(error));
        },
      },
    );
  }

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
        onSelect: () => choose(option.id),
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
