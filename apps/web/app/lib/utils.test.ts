import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { normalizeFields } from "~/lib/normalize";
import {
  clockTime,
  cn,
  dayLabel,
  fileSize,
  firstChar,
  hueFor,
  initials,
  lastSeenLabel,
  pluralize,
  relativeTime,
  truncate,
  uuid,
} from "~/lib/utils";

describe("cn", () => {
  it("drops falsy values and joins the rest", () => {
    expect(cn("flex", false && "hidden", undefined, null, "gap-1")).toBe("flex gap-1");
  });

  it("lets the last conflicting utility win", () => {
    // Guards the rail bug: a conditional "text-muted" followed by an injected
    // "text-accent" collapses to one class, so only one of them can survive.
    expect(cn("text-muted", "text-accent")).toBe("text-accent");
    expect(cn("px-2", "px-4")).toBe("px-4");
  });
});

describe("initials", () => {
  it("returns a placeholder when there is no name", () => {
    expect(initials(null)).toBe("?");
    expect(initials(undefined)).toBe("?");
    expect(initials("   ")).toBe("?");
  });

  it("uses the first two letters of a single word", () => {
    expect(initials("an")).toBe("AN");
    expect(initials("Bảo")).toBe("BẢ");
  });

  it("uses the first and last word of a full name", () => {
    expect(initials("Mai Anh")).toBe("MA");
    expect(initials("Nguyễn Văn Bảo Long")).toBe("NL");
    expect(initials("  Trần   Thảo Vy ")).toBe("TV");
  });
});

describe("firstChar", () => {
  it("uppercases the first character and falls back to ?", () => {
    expect(firstChar("mai")).toBe("M");
    expect(firstChar("  bảo")).toBe("B");
    expect(firstChar("")).toBe("?");
    expect(firstChar(null)).toBe("?");
  });
});

describe("hueFor", () => {
  it("is stable for the same id", () => {
    expect(hueFor("01M9QQGF9MC7PAC3Y8B0EJ5FBR")).toBe(hueFor("01M9QQGF9MC7PAC3Y8B0EJ5FBR"));
  });

  it("stays inside the colour wheel", () => {
    for (const id of ["a", "user-1", "01M9QQGF9MC7PAC3Y8B0EJ5FBR", "x".repeat(64)]) {
      const hue = hueFor(id);
      expect(hue).toBeGreaterThanOrEqual(0);
      expect(hue).toBeLessThan(360);
    }
  });

  it("separates different ids", () => {
    expect(hueFor("user-1")).not.toBe(hueFor("user-2"));
  });
});

describe("uuid", () => {
  it("produces v4-shaped, unique values", () => {
    const a = uuid();
    const b = uuid();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(a).not.toBe(b);
  });
});

describe("fileSize", () => {
  it("handles empty and invalid sizes", () => {
    expect(fileSize(0)).toBe("0 B");
    expect(fileSize(-5)).toBe("0 B");
    expect(fileSize(Number.NaN)).toBe("0 B");
  });

  it("uses the matching unit", () => {
    expect(fileSize(999)).toBe("999 B");
    expect(fileSize(1024)).toBe("1.0 KB");
    expect(fileSize(1536)).toBe("1.5 KB");
    expect(fileSize(10 * 1024 * 1024)).toBe("10 MB");
  });
});

describe("truncate", () => {
  it("leaves short values untouched and ellipsises long ones", () => {
    expect(truncate("abcdef", 6)).toBe("abcdef");
    expect(truncate("abcdef", 4)).toBe("abc…");
    expect(truncate("abcdef", 1)).toBe("…");
  });
});

describe("pluralize", () => {
  it("picks the singular only for exactly one", () => {
    expect(pluralize(0, "tin nhắn", "tin nhắn")).toBe("0 tin nhắn");
    expect(pluralize(1, "thành viên", "thành viên")).toBe("1 thành viên");
    expect(pluralize(2, "thành viên", "thành viên")).toBe("2 thành viên");
  });
});

describe("normalizeFields", () => {
  it("wraps single strings into arrays", () => {
    expect(normalizeFields({ email: "Sai định dạng" })).toEqual({ email: ["Sai định dạng"] });
  });

  it("keeps arrays and ignores a missing payload", () => {
    expect(normalizeFields({ email: ["A", "B"] })).toEqual({ email: ["A", "B"] });
    expect(normalizeFields(undefined)).toEqual({});
  });
});

describe("clockTime", () => {
  it("renders HH:mm and blanks invalid input", () => {
    expect(clockTime("2026-01-02T03:04:00Z")).toMatch(/^\d{2}:\d{2}$/);
    expect(clockTime("")).toBe("");
    expect(clockTime(null)).toBe("");
    expect(clockTime("not-a-date")).toBe("");
  });
});

describe("dayLabel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("names today and yesterday in Vietnamese", () => {
    expect(dayLabel("2026-06-15T09:00:00Z")).toBe("Hôm nay");
    expect(dayLabel("2026-06-14T09:00:00Z")).toBe("Hôm qua");
  });

  it("uses a weekday within the last week", () => {
    const label = dayLabel("2026-06-12T09:00:00Z");
    expect(label).not.toBe("Hôm nay");
    expect(label).not.toBe("Hôm qua");
    expect(label).not.toMatch(/\d/);
  });

  it("falls back to a date for older messages", () => {
    expect(dayLabel("2026-01-02T09:00:00Z")).toMatch(/^0?2[/-]0?1[/-]2026$/);
  });

  it("blanks invalid input", () => {
    expect(dayLabel(undefined)).toBe("");
    expect(dayLabel("nope")).toBe("");
  });
});

describe("relativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts up through minutes, hours and days", () => {
    expect(relativeTime("2026-06-15T11:59:30Z")).toBe("Vừa xong");
    expect(relativeTime("2026-06-15T11:45:00Z")).toBe("15 phút");
    expect(relativeTime("2026-06-15T09:00:00Z")).toBe("3 giờ");
    expect(relativeTime("2026-06-13T12:00:00Z")).toBe("2 ngày");
  });

  it("switches to a date after a week", () => {
    expect(relativeTime("2026-05-01T12:00:00Z")).toMatch(/^0?1[/-]0?5$/);
  });

  it("blanks invalid input", () => {
    expect(relativeTime(null)).toBe("");
    expect(relativeTime("nope")).toBe("");
  });
});

describe("lastSeenLabel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("describes presence in Vietnamese", () => {
    expect(lastSeenLabel(null)).toBe("Không hoạt động");
    expect(lastSeenLabel("2026-06-15T11:59:00Z")).toBe("Đang hoạt động");
    expect(lastSeenLabel("2026-06-15T11:30:00Z")).toBe("Hoạt động 30 phút trước");
    expect(lastSeenLabel("2026-06-15T09:00:00Z")).toBe("Hoạt động 3 giờ trước");
  });
});
