import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { Providers } from "~/components/Providers";
import { Rail } from "~/components/Rail";
import type { Me } from "~/lib/types";

/**
 * Regression guard: every rail link is wrapped in a Radix tooltip, whose
 * `asChild` trigger merges props through `Slot`. `Slot` concatenates
 * `className` values with string coercion, so a `className={({ isActive }) => …}`
 * callback became the literal source text of that function on the server and a
 * different string on the client — a hydration mismatch, and an active link
 * that looked identical to an inactive one.
 */
const me = {
  id: "01M9QQGF9MC7PAC3Y8B0EJ5FBR",
  username: "mai.anh",
  display_name: "Mai Anh",
  avatar_url: null,
  bio: null,
  status: "online",
  is_online: true,
  last_seen_at: null,
  created_at: null,
  email: "mai.anh@nexora.test",
  email_verified: true,
  is_moderator: true,
} as unknown as Me;

const features = { groups: true, bookmarks: true, notifications: true };

function rail() {
  return screen.getByRole("complementary", { name: "Điều hướng chính" });
}

// The rail also hosts the theme menu, which reads the session context, so every
// render has to sit inside <Providers>.
function renderRail(user: Me = me, path = "/app/contacts") {
  return render(
    <Providers bootstrap={null}>
      <MemoryRouter initialEntries={[path]}>
        <Rail me={user} features={features} unreadNotifications={2} onLogout={vi.fn()} />
      </MemoryRouter>
    </Providers>,
  );
}

describe("Rail", () => {
  it("gives every link a literal class string instead of a function", () => {
    renderRail();
    for (const link of within(rail()).getAllByRole("link")) {
      expect(link.className).not.toContain("=>");
      expect(link.className).not.toContain("isActive");
    }
  });

  it("marks the current section and carries its active styling", () => {
    renderRail();
    const active = within(rail()).getByRole("link", { name: "Danh bạ" });
    expect(active.getAttribute("aria-current")).toBe("page");
    expect(active.getAttribute("class")).toContain("aria-[current=page]:text-accent");
    expect(active.getAttribute("class")).toContain("aria-[current=page]:bg-accent-soft");
  });

  it("does not mark other sections as current", () => {
    renderRail();
    expect(rail().querySelectorAll('a[aria-current="page"]')).toHaveLength(1);
    expect(
      within(rail()).getByRole("link", { name: "Hộp thư" }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("shows the moderator destination only for moderators", () => {
    const { unmount } = renderRail();
    expect(within(rail()).getByRole("link", { name: "Kiểm duyệt" })).not.toBeNull();
    unmount();

    render(
      <Providers bootstrap={null}>
        <MemoryRouter initialEntries={["/app/contacts"]}>
          <Rail me={{ ...me, is_moderator: false } as Me} features={features} onLogout={vi.fn()} />
        </MemoryRouter>
      </Providers>,
    );
    expect(screen.queryByRole("link", { name: "Kiểm duyệt" })).toBeNull();
  });
});
