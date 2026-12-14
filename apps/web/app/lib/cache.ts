import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import { keys } from "./query";
import type { Conversation, Message, MessagesPage, SavedItem } from "./types";

export type MessagesCache = InfiniteData<MessagesPage, number>;

function sameMessage(candidate: Message, incoming: Message): boolean {
  if (candidate.id === incoming.id) return true;
  return Boolean(incoming.client_id) && candidate.client_id === incoming.client_id;
}

/**
 * Insert or reconcile a message inside the paged cache. Realtime payloads are
 * viewer-neutral, so per-viewer bits (my reactions, bookmark flag) are kept from
 * whatever the browser already knew.
 */
export function upsertMessage(queryClient: QueryClient, conversationId: string, incoming: Message): void {
  queryClient.setQueryData<MessagesCache>(keys.messages(conversationId), (data) => {
    if (!data) return data;

    let replaced = false;
    const pages = data.pages.map((page) => {
      if (!page.data.some((candidate) => sameMessage(candidate, incoming))) return page;

      replaced = true;
      return {
        ...page,
        data: page.data.map((candidate) =>
          sameMessage(candidate, incoming)
            ? {
                ...incoming,
                my_reactions: incoming.my_reactions.length > 0 ? incoming.my_reactions : candidate.my_reactions,
                bookmarked: incoming.bookmarked || candidate.bookmarked,
              }
            : candidate,
        ),
      };
    });

    if (replaced) return { ...data, pages };

    const newest = pages[0];
    if (!newest) return data;

    return {
      ...data,
      pages: [
        {
          ...newest,
          data: [...newest.data, incoming],
          meta: {
            ...newest.meta,
            newest_seq: Math.max(newest.meta.newest_seq ?? 0, incoming.seq),
          },
        },
        ...pages.slice(1),
      ],
    };
  });
}

export function patchMessage(
  queryClient: QueryClient,
  conversationId: string,
  messageId: string,
  patch: Partial<Message>,
): void {
  queryClient.setQueryData<MessagesCache>(keys.messages(conversationId), (data) => {
    if (!data) return data;

    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: page.data.map((message) => (message.id === messageId ? { ...message, ...patch } : message)),
      })),
    };
  });

  queryClient.setQueryData<{ data: SavedItem[] }>(keys.saved, (result) =>
    result && {
      ...result,
      data: result.data.map((item) => item.message.id === messageId
        ? { ...item, message: { ...item.message, ...patch } }
        : item),
    },
  );
}

export function removeMessage(queryClient: QueryClient, conversationId: string, messageId: string): void {
  queryClient.setQueryData<MessagesCache>(keys.messages(conversationId), (data) => {
    if (!data) return data;

    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: page.data.map((message) =>
          message.id === messageId
            ? { ...message, deleted_at: new Date().toISOString(), body: null, attachments: [] }
            : message,
        ),
      })),
    };
  });
}

/** Move a conversation to the top and preview the incoming message. */
export function bumpConversation(
  queryClient: QueryClient,
  conversationId: string,
  message: Message | null,
  options: { incrementUnread: boolean },
): void {
  queryClient.setQueryData<Conversation[]>(keys.conversations, (list) => {
    if (!list) return list;

    const next = list.map((conversation) => {
      if (conversation.id !== conversationId) return conversation;

      return {
        ...conversation,
        last_message: message
          ? {
              id: message.id,
              seq: message.seq,
              body: message.deleted_at ? null : message.body,
              type: message.type,
              sender_id: message.sender_id,
              created_at: message.created_at,
            }
          : conversation.last_message,
        unread_count: options.incrementUnread
          ? conversation.unread_count + 1
          : conversation.unread_count,
        next_seq: message ? Math.max(conversation.next_seq, message.seq + 1) : conversation.next_seq,
        updated_at: message?.created_at ?? conversation.updated_at,
      };
    });

    return [...next].sort((a, b) => {
      const left = a.last_message?.created_at ?? a.updated_at ?? a.created_at ?? "";
      const right = b.last_message?.created_at ?? b.updated_at ?? b.created_at ?? "";
      return right.localeCompare(left);
    });
  });

  queryClient.setQueryData<Conversation>(keys.conversation(conversationId), (conversation) =>
    conversation
      ? {
          ...conversation,
          last_message: message
            ? {
                id: message.id,
                seq: message.seq,
                body: message.deleted_at ? null : message.body,
                type: message.type,
                sender_id: message.sender_id,
                created_at: message.created_at,
              }
            : conversation.last_message,
          next_seq: message ? Math.max(conversation.next_seq, message.seq + 1) : conversation.next_seq,
        }
      : conversation,
  );
}

export function clearConversationUnread(queryClient: QueryClient, conversationId: string, seq: number): void {
  queryClient.setQueryData<Conversation[]>(keys.conversations, (list) =>
    list
      ? list.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, unread_count: 0, last_read_seq: Math.max(conversation.last_read_seq, seq) }
            : conversation,
        )
      : list,
  );

  queryClient.setQueryData<Conversation>(keys.conversation(conversationId), (conversation) =>
    conversation
      ? {
          ...conversation,
          unread_count: 0,
          last_read_seq: Math.max(conversation.last_read_seq, seq),
        }
      : conversation,
  );
}
