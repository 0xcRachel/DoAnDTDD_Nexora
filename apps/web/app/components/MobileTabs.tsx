import { NavLink } from "@remix-run/react";
import { Bell, Bookmark, MessageSquare, MessagesSquare, Users } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

interface TabItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
  badge?: number;
  feature?: string;
}

/** Bottom tab bar shown below `md`, replacing the rail on small screens. */
export function MobileTabs({
  unreadNotifications = 0,
  features = {},
}: {
  unreadNotifications?: number;
  features?: Record<string, boolean>;
}) {
  const items: TabItem[] = [
    { to: "/app", label: "Hộp thư", icon: <MessageSquare className="h-[20px] w-[20px]" />, end: true },
    { to: "/app/contacts", label: "Danh bạ", icon: <Users className="h-[20px] w-[20px]" /> },
    {
      to: "/app/groups",
      label: "Nhóm",
      icon: <MessagesSquare className="h-[20px] w-[20px]" />,
      feature: "groups",
    },
    { to: "/app/saved", label: "Đã lưu", icon: <Bookmark className="h-[20px] w-[20px]" /> },
    {
      to: "/app/notifications",
      label: "Thông báo",
      icon: <Bell className="h-[20px] w-[20px]" />,
      badge: unreadNotifications,
      feature: "notifications",
    },
  ];

  return (
    <nav
      aria-label="Điều hướng di động"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 md:hidden",
        "border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md",
      )}
    >
      <ul className="flex items-stretch">
        {items
          .filter((item) => !item.feature || features[item.feature] !== false)
          .map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "relative flex h-[54px] flex-col items-center justify-center gap-1",
                    "text-[10.5px] font-medium",
                    "transition-colors duration-140 ease-editorial",
                    isActive ? "text-ink" : "text-faint hover:text-ink",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 top-0 mx-auto h-[2px] w-7 rounded-b-full",
                        "transition-opacity duration-180 ease-editorial",
                        isActive ? "bg-ink opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="relative">
                      {item.icon}
                      {item.badge && item.badge > 0 ? (
                        <span className="absolute -right-1.5 -top-1 h-[7px] w-[7px] rounded-full bg-danger ring-2 ring-surface" />
                      ) : null}
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
      </ul>
    </nav>
  );
}
