import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { Link, Outlet, useLoaderData, useLocation, useNavigate, useParams } from "@remix-run/react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CommandPalette } from "~/components/CommandPalette";
import { InboxPanel } from "~/components/InboxPanel";
import { MobileTabs } from "~/components/MobileTabs";
import { QuickCreateGroup } from "~/components/QuickCreateGroup";
import { Rail } from "~/components/Rail";
import { useSession } from "~/components/Providers";
import { api } from "~/lib/api.client";
import { messageOf } from "~/lib/api.error";
import { requireBootstrap } from "~/lib/api.server";
import { useConversations, useNotifications } from "~/lib/hooks";
import { useRealtime } from "~/lib/useRealtime";
import { toast } from "~/lib/toast";

export async function loader({ request }: LoaderFunctionArgs) {
  return json({ me: (await requireBootstrap(request)).user });
}

export default function AppShell() {
  const { me: serverUser } = useLoaderData<typeof loader>();
  const { user, features } = useSession();
  const me = user?.id === serverUser.id ? user : serverUser;
  const { pathname } = useLocation();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const inbox = useConversations();
  const notifications = useNotifications();
  const unread = notifications.data?.unread_count ?? me.unread_notifications ?? 0;
  const isChat = pathname.startsWith("/app/chat/");
  const isSecondary = !isChat && pathname.replace(/\/$/, "") !== "/app";
  const [palette, setPalette] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const conversations = inbox.data ?? [];
  const active = conversations.find((item) => item.id === conversationId);
  useRealtime(active ? [active, ...conversations.filter((item) => item.id !== active.id)] : conversations, me.id);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.repeat) {
        event.preventDefault();
        setPalette((open) => !open);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await api("/api/v1/auth/logout", { method: "POST" });
      client.clear();
      window.location.assign("/login");
    } catch (error) {
      toast.error(messageOf(error));
      setSigningOut(false);
    }
  }

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-canvas">
      <Rail me={me} features={features} unreadNotifications={unread} onLogout={() => void logout()} />
      {!isSecondary && <aside className={(isChat ? "hidden md:flex " : "flex ") + "min-h-0 w-full shrink-0 flex-col panel-edge md:w-[300px] xl:w-[330px]"}>
        <InboxPanel me={me} conversations={conversations} activeId={conversationId ?? null}
          loading={inbox.isPending} error={inbox.error} unreadNotifications={unread} className="min-h-0 flex-1"
          onSelect={(id) => navigate("/app/chat/" + id)} onNewChat={() => navigate("/app/contacts")}
          onNewGroup={() => setCreatingGroup(true)}
          onRetry={() => void inbox.refetch()} />
        {!isChat && <div className="flex items-center justify-between border-t border-line bg-surface px-4 pb-20 pt-2.5 text-[12.5px] font-semibold text-muted md:hidden [&>*]:rounded-xs [&>*]:px-1.5 [&>*]:py-1 [&>*:hover]:text-ink [&>*]:transition-colors [&>*]:duration-140">
          <Link to="/app/settings/profile">Cài đặt</Link>
          <button type="button" onClick={() => setPalette(true)}>Tìm kiếm</button>
          <button type="button" disabled={signingOut} onClick={() => void logout()}>Đăng xuất</button>
        </div>}
      </aside>}
      <main className={(isChat || isSecondary ? "flex " : "hidden md:flex ") +
        "min-h-0 min-w-0 flex-1 flex-col bg-canvas " + (isSecondary ? "relative overflow-y-auto pb-20 md:pb-0" : "")}>
        <Outlet />
      </main>
      {!isChat && <MobileTabs unreadNotifications={unread} features={features} />}
      <CommandPalette open={palette} onOpenChange={setPalette} />
      <QuickCreateGroup open={creatingGroup} onOpenChange={setCreatingGroup} />
    </div>
  );
}
