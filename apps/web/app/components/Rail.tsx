import { Link, NavLink } from "@remix-run/react";
import {
  Bell,
  Bookmark,
  Settings,
  MessageSquare,
  MessagesSquare,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";

import { Avatar } from "~/components/Avatar";
import { Menu } from "~/components/Menu";
import { ThemeMenu } from "~/components/ThemeControl";
import { Tooltip } from "~/components/Tooltip";
import type { Me } from "~/lib/types";
import { cn } from "~/lib/utils";

interface RailItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
  end?: boolean;
  feature?: string;
}

/** Two offset speech shapes: the NEXORA monogram, never a stock glyph. */
function BrandMark() {
  return (
    <span className="relative flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand-plate text-brand-mark">
      <svg viewBox="0 0 28 28" className="h-[21px] w-[21px]" aria-hidden="true">
        <path
          d="M4.2 8.6a3.6 3.6 0 0 1 3.6-3.6h4.9a3.6 3.6 0 0 1 3.6 3.6v5.6a3.6 3.6 0 0 1-3.6 3.6H9.9l-3 2.7a.9.9 0 0 1-1.5-.68v-2.2a3.6 3.6 0 0 1-1.2-2.68z"
          fill="currentColor"
          opacity="0.96"
        />
        <path
          d="M11.9 14.2a3.6 3.6 0 0 1 3.6-3.6h4.9a3.6 3.6 0 0 1 3.6 3.6v5.6a3.6 3.6 0 0 1-3.6 3.6h-2.8l-3 2.7a.9.9 0 0 1-1.5-.68v-2.2a3.6 3.6 0 0 1-1.2-2.68z"
          fill="currentColor"
          opacity="0.55"
        />
      </svg>
    </span>
  );
}

const railItem = [
  "relative flex h-10 w-10 items-center justify-center rounded-md",
  "text-muted transition-[background-color,color,box-shadow] duration-140 ease-editorial",
  "hover:bg-elevated hover:text-ink",
  "aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent",
  "before:absolute before:-left-[13px] before:top-1/2 before:h-4 before:w-[2px] before:-translate-y-1/2",
  "before:rounded-r before:bg-accent before:opacity-0 before:transition-opacity before:duration-140",
  "before:content-[''] aria-[current=page]:before:opacity-100",
].join(" ");

/**
 * Fixed-width application rail: brand, primary destinations, theme and account.
 * Hidden below the `md` breakpoint where the bottom tabs take over.
 */
export function Rail({
  me,
  features,
  unreadNotifications = 0,
  onLogout,
}: {
  me: Me;
  features: Record<string, boolean>;
  unreadNotifications?: number;
  onLogout: () => void;
}) {
  const items: RailItem[] = [
    { to: "/app", label: "Hộp thư", icon: <MessageSquare className="h-[21px] w-[21px]" />, end: true },
    { to: "/app/contacts", label: "Danh bạ", icon: <Users className="h-[21px] w-[21px]" /> },
    {
      to: "/app/groups",
      label: "Nhóm",
      icon: <MessagesSquare className="h-[21px] w-[21px]" />,
      feature: "groups",
    },
    {
      to: "/app/saved",
      label: "Đã lưu",
      icon: <Bookmark className="h-[21px] w-[21px]" />,
      feature: "bookmarks",
    },
    {
      to: "/app/notifications",
      label: "Thông báo",
      icon: <Bell className="h-[21px] w-[21px]" />,
      badge: unreadNotifications,
      feature: "notifications",
    },
  ];

  return (
    <aside
      className="relative hidden w-[72px] shrink-0 flex-col items-center border-r border-line bg-rail py-4 md:flex"
      aria-label="Điều hướng chính"
    >
      <Link
        to="/app"
        aria-label="NEXORA — Hộp thư"
        className="mb-6 block rounded-[10px] transition-opacity duration-140 ease-editorial hover:opacity-80"
      >
        <BrandMark />
      </Link>

      <nav className="flex flex-1 flex-col items-center gap-1.5">
        {items
          .filter((item) => !item.feature || features[item.feature] !== false)
          .map((item) => (
            <Tooltip key={item.to} label={item.label} side="right">
              <NavLink to={item.to} end={item.end} aria-label={item.label} className={railItem}>
                {item.icon}
                {item.badge && item.badge > 0 ? (
                  <span
                    className={cn(
                      "absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center",
                      "rounded-full bg-danger px-1 text-[9px] font-bold leading-none text-canvas ring-2 ring-rail",
                    )}
                  >
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                ) : null}
              </NavLink>
            </Tooltip>
          ))}

        {me.is_moderator ? (
          <Tooltip label="Kiểm duyệt" side="right">
            <NavLink to="/admin/reports" aria-label="Kiểm duyệt" className={railItem}>
              <ShieldAlert className="h-[21px] w-[21px]" />
            </NavLink>
          </Tooltip>
        ) : null}
      </nav>

      <div className="mt-3 flex flex-col items-center gap-1.5 pt-3">
        <span aria-hidden="true" className="mb-1.5 h-px w-7 bg-line" />
        <ThemeMenu className="text-muted hover:text-ink" />
        <Tooltip label="Cài đặt" side="right">
          <NavLink to="/app/settings/profile" aria-label="Cài đặt" className={railItem}>
            <Settings className="h-[21px] w-[21px]" />
          </NavLink>
        </Tooltip>

        <span aria-hidden="true" className="my-1.5 h-px w-7 bg-line" />

        <Menu
          side="right"
          align="end"
          label={me.display_name}
          trigger={
            <button
              type="button"
              className="rounded-full ring-offset-2 ring-offset-rail transition-transform duration-100 ease-editorial focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.97]"
              aria-label="Tài khoản"
            >
              <Avatar name={me.display_name} src={me.avatar_url} size="sm" online={me.status !== "away"} ring />
            </button>
          }
          items={[
            { label: "Hồ sơ của bạn", onSelect: () => { window.location.href = "/app/settings/profile"; } },
            { label: "Quyền riêng tư", onSelect: () => { window.location.href = "/app/settings/privacy"; } },
            { label: "Giao diện", onSelect: () => { window.location.href = "/app/settings/appearance"; } },
            { label: "Đăng xuất", danger: true, separatorBefore: true, onSelect: onLogout },
          ]}
        />
      </div>
    </aside>
  );
}
