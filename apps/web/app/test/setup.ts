import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/**
 * jsdom ships no `matchMedia`, but the theme store asks it for the palette on
 * hydrate and watches it for system changes. A light-preferring stub keeps
 * those calls harmless; a test that cares about the OS preference can override
 * it locally.
 */
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  cleanup();
});
