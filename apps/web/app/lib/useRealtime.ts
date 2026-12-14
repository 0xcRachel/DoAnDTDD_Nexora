import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useSession } from "~/components/Providers";
import { useActiveChat } from "./active";
import { bumpConversation, clearConversationUnread, patchMessage, removeMessage, upsertMessage } from "./cache";
import { keys } from "./query";
import { getEcho } from "./realtime";
import { useReceiptStore } from "./receipts";
import { toast } from "./toast";
import { useTypingStore } from "./typing";
import type { Conversation, Message, ReactionGroup, RealtimeEvent } from "./types";

/** Channel fan-out is capped so a huge inbox cannot open hundreds of sockets. */
const MAX_CHANNELS = 40;

function notificationCopy(type: string): string {
  switch (type) {
    case "mention":
      return "Bạn được nhắc đến trong một cuộc trò chuyện";
    case "friend_request":
      return "Bạn có lời mời kết bạn mới";
    case "friend_accept":
      return "Lời mời kết bạn đã được chấp nhận";
    case "report":
      return "Báo cáo của bạn đã được xem xét";
    default:
      return "Bạn có thông báo mới";
  }
}

/**
 * One realtime subscription for the whole authenticated app: every visible
 * conversation plus the user's personal channel. Handlers only write caches and
 * ephemeral stores, so no component needs its own socket lifecycle.
 */
export function useRealtime(conversations: Conversation[], meId: string): void {
  const queryClient = useQueryClient();
  const realtime = useSession().realtime;
  const channelIds = conversations.slice(0, MAX_CHANNELS).map((conversation) => conversation.id);
  const signature = channelIds.join(",");

  useEffect(() => {
    const echo = getEcho(realtime);
    if (!echo) return;

    const cleanups: (() => void)[] = [];

    const onCreated = (event: RealtimeEvent<{ message: Message }>) => {
      const message = event.payload?.message;
      if (!message) return;

      const conversationId = event.conversation_id ?? message.conversation_id;
      const active = useActiveChat.getState().id === conversationId;
      const mine = message.sender_id === meId;

      bumpConversation(queryClient, conversationId, message, {
        incrementUnread: !mine && !active,
      });
      upsertMessage(queryClient, conversationId, message);

      if (active) {
        void queryClient.invalidateQueries({ queryKey: keys.conversation(conversationId) });
      }
    };

    const onUpdated = (event: RealtimeEvent<{ message: Message }>) => {
      const message = event.payload?.message;
      if (!message) return;
      upsertMessage(queryClient, message.conversation_id, message);
    };

    const onDeleted = (event: RealtimeEvent<{ message_id: string }>) => {
      const conversationId = event.conversation_id;
      const messageId = event.payload?.message_id;
      if (!conversationId || !messageId) return;
      removeMessage(queryClient, conversationId, messageId);
      void queryClient.invalidateQueries({ queryKey: keys.pinned(conversationId) });
      void queryClient.invalidateQueries({ queryKey: keys.saved });
    };

    const onReaction = (
      event: RealtimeEvent<{
        message_id: string;
        reactions: ReactionGroup[];
        my_reactions: string[];
      }>,
    ) => {
      const conversationId = event.conversation_id;
      const payload = event.payload;
      if (!conversationId || !payload?.message_id) return;
      const reactions = payload.reactions ?? [];
      patchMessage(queryClient, conversationId, payload.message_id, {
        reactions,
        my_reactions: reactions.filter((reaction) => reaction.user_ids.includes(meId)).map((reaction) => reaction.emoji),
      });
    };

    const onReceipt = (event: RealtimeEvent<{ user_id: string; last_read_seq: number }>) => {
      const conversationId = event.conversation_id;
      const payload = event.payload;
      if (!conversationId || !payload?.user_id) return;

      useReceiptStore.getState().apply(conversationId, payload.user_id, payload.last_read_seq);

      if (payload.user_id === meId) {
        clearConversationUnread(queryClient, conversationId, payload.last_read_seq);
      }
    };

    const onTyping = (
      event: RealtimeEvent<{ user_id: string; display_name: string; is_typing: boolean }>,
    ) => {
      const conversationId = event.conversation_id;
      const payload = event.payload;
      if (!conversationId || !payload?.user_id || payload.user_id === meId) return;

      useTypingStore
        .getState()
        .setTyping(conversationId, payload.user_id, payload.display_name, payload.is_typing);
    };

    const onConversation = () => {
      void queryClient.invalidateQueries({ queryKey: keys.conversations });
    };

    for (const id of channelIds) {
      const channel = echo.private(`conversation.${id}`);
      channel.listen(".message.created", onCreated as (payload: unknown) => void);
      channel.listen(".message.updated", onUpdated as (payload: unknown) => void);
      channel.listen(".message.deleted", onDeleted as (payload: unknown) => void);
      channel.listen(".reaction.changed", onReaction as (payload: unknown) => void);
      channel.listen(".receipt.updated", onReceipt as (payload: unknown) => void);
      channel.listen(".typing.changed", onTyping as (payload: unknown) => void);
      channel.listen(".conversation.updated", onConversation as (payload: unknown) => void);
      cleanups.push(() => echo.leave(`conversation.${id}`));
    }

    const personal = echo.private(`user.${meId}`);

    personal.listen(".notification.created", ((event: RealtimeEvent<{ notification: { type: string } }>) => {
      void queryClient.invalidateQueries({ queryKey: keys.notifications });
      void queryClient.invalidateQueries({ queryKey: keys.me });
      toast.info(notificationCopy(event.payload?.notification?.type ?? ""));
    }) as (payload: unknown) => void);

    personal.listen(".conversation.invited", ((event: RealtimeEvent<{ title?: string | null }>) => {
      void queryClient.invalidateQueries({ queryKey: keys.conversations });
      toast.info(
        event.payload?.title
          ? `Bạn vừa được thêm vào "${event.payload.title}"`
          : "Bạn vừa được thêm vào một cuộc trò chuyện",
      );
    }) as (payload: unknown) => void);

    cleanups.push(() => echo.leave(`user.${meId}`));

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [signature, meId, realtime, queryClient]);
}
