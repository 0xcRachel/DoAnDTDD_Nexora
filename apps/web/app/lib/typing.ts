import { create } from "zustand";

interface TypingEntry {
  display_name: string;
  at: number;
}

interface TypingState {
  /** conversationId -> userId -> entry */
  byConversation: Record<string, Record<string, TypingEntry>>;
  setTyping: (
    conversationId: string,
    userId: string,
    displayName: string,
    isTyping: boolean,
  ) => void;
  clearConversation: (conversationId: string) => void;
}

const TTL_MS = 5_000;

/**
 * Ephemeral presence of who is typing. Lives in memory only: a reload cannot
 * leave a stale "đang nhập" label behind, and nothing needs to be persisted.
 */
export const useTypingStore = create<TypingState>((set, get) => ({
  byConversation: {},

  setTyping: (conversationId, userId, displayName, isTyping) => {
    set((state) => {
      const current = { ...(state.byConversation[conversationId] ?? {}) };

      if (isTyping) {
        current[userId] = { display_name: displayName, at: Date.now() };
      } else {
        delete current[userId];
      }

      return { byConversation: { ...state.byConversation, [conversationId]: current } };
    });

    if (isTyping) {
      window.setTimeout(() => {
        const entry = get().byConversation[conversationId]?.[userId];
        if (entry && Date.now() - entry.at >= TTL_MS - 50) {
          get().setTyping(conversationId, userId, displayName, false);
        }
      }, TTL_MS);
    }
  },

  clearConversation: (conversationId) => {
    set((state) => {
      const next = { ...state.byConversation };
      delete next[conversationId];
      return { byConversation: next };
    });
  },
}));
