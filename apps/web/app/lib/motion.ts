import { gsap } from "gsap";

/**
 * The single gate for JS-driven motion. OS preference wins, then the in-app
 * motion switch written by the theme store.
 */
export function motionAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.motion === "off") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Reveal a set of elements in reading order. The stagger tightens as the batch
 * grows so a long thread never feels slow, and distance eases off for the same
 * reason. Returns the timeline so callers can revert it on cleanup.
 */
export function revealBatch(
  targets: Element[] | NodeListOf<Element> | null | undefined,
  {
    y = 10,
    duration = 0.42,
    maxStagger = 0.06,
    from = 0,
  }: { y?: number; duration?: number; maxStagger?: number; from?: number } = {},
) {
  if (!targets || !motionAllowed()) return null;

  const list = gsap.utils.toArray<Element>(targets);
  if (list.length === 0) return null;

  const count = Math.max(list.length - from, 1);
  const stagger = gsap.utils.clamp(0.012, maxStagger, 0.36 / count);

  return gsap.from(list.slice(from), {
    y,
    opacity: 0,
    duration,
    stagger,
    ease: "power2.out",
    clearProps: "opacity,transform",
  });
}

/**
 * One element settling into place — new messages, a result list, an empty
 * state. Short enough that repeated use never feels like a page transition.
 */
export function settleIn(target: Element | null | undefined, { y = 7, duration = 0.28 } = {}) {
  if (!target || !motionAllowed()) return null;
  return gsap.from(target, {
    y,
    opacity: 0,
    duration,
    ease: "power2.out",
    clearProps: "opacity,transform",
  });
}

/**
 * Map a 0..1 progress value onto a small visual range, used for scroll-linked
 * accents. Kept here so every component uses the same curve.
 */
export function progressTo(from: number, to: number) {
  const map = gsap.utils.mapRange(0, 1, from, to);
  return (progress: number) => map(gsap.utils.clamp(0, 1, progress));
}
