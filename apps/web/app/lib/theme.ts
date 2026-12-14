import { create } from "zustand";

import type { Theme } from "./types";

const THEME_KEY = "nexora.theme";
const MOTION_KEY = "nexora.motion";

const META_COLOR: Record<"light" | "dark", string> = {
  light: "#f6f4ef",
  dark: "#101113",
};

function prefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveDark(theme: Theme): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return prefersDark();
}

/**
 * Flips the palette on `<html>` and keeps the browser chrome in step. The first
 * paint is silent; a user-initiated change briefly wears `data-theme-swap` so
 * the planes cross-fade instead of snapping.
 */
function paint(theme: Theme, animate = false): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const dark = resolveDark(theme);

  if (animate) {
    root.setAttribute("data-theme-swap", "");
    window.setTimeout(() => root.removeAttribute("data-theme-swap"), 260);
  }

  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", META_COLOR[dark ? "dark" : "light"]);
}

interface ThemeState {
  theme: Theme;
  motion: boolean;
  hydrated: boolean;
  setTheme: (theme: Theme, animate?: boolean) => void;
  setMotion: (enabled: boolean) => void;
  hydrate: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "system",
  motion: true,
  hydrated: false,

  setTheme: (theme, animate = true) => {
    if (typeof window !== "undefined") window.localStorage.setItem(THEME_KEY, theme);
    paint(theme, animate);
    set({ theme });
  },

  setMotion: (enabled) => {
    if (typeof window !== "undefined") window.localStorage.setItem(MOTION_KEY, enabled ? "on" : "off");
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-motion", enabled ? "on" : "off");
    }
    set({ motion: enabled });
  },

  hydrate: () => {
    if (get().hydrated || typeof window === "undefined") return;
    const storedTheme = window.localStorage.getItem(THEME_KEY);
    const theme: Theme =
      storedTheme === "light" || storedTheme === "dark" || storedTheme === "system" ? storedTheme : "system";
    const motion = window.localStorage.getItem(MOTION_KEY) !== "off";

    paint(theme);
    document.documentElement.setAttribute("data-motion", motion ? "on" : "off");
    set({ theme, motion, hydrated: true });
  },
}));

/** Follow the OS palette while the user keeps "system" selected. */
export function watchSystemTheme(): () => void {
  if (typeof window === "undefined") return () => {};
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => {
    if (useThemeStore.getState().theme === "system") paint("system");
  };
  query.addEventListener("change", handler);
  return () => query.removeEventListener("change", handler);
}

/** Motion is on only when the user and the OS both allow it. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  if (!useThemeStore.getState().motion) return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
