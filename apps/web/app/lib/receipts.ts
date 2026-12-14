import { create } from "zustand";

interface ReceiptState {
  /** conversationId -> userId -> highest seq that user has read */
  byConversation: Record<string, Record<string, number>>;
  apply: (conversationId: string, userId: string, seq: number) => void;
  seed: (conversationId: string, userId: string, seq: number) => void;
  clear: () => void;
}

/**
 * Other members' read positions, learned from `receipt.updated` events. The
 * API never ships these in the conversation payload (they are private), so the
 * UI only claims "đã xem" when a live receipt actually proves it.
 */
export const useReceiptStore = create<ReceiptState>((set) => ({
  byConversation: {},

  apply: (conversationId, userId, seq) => {
    set((state) => {
      const current = state.byConversation[conversationId] ?? {};
      if ((current[userId] ?? -1) >= seq) return state;
      return {
        byConversation: {
          ...state.byConversation,
          [conversationId]: { ...current, [userId]: seq },
        },
      };
    });
  },

  seed: (conversationId, userId, seq) => {
    set((state) => {
      const current = state.byConversation[conversationId] ?? {};
      return {
        byConversation: {
          ...state.byConversation,
          [conversationId]: { ...current, [userId]: Math.max(current[userId] ?? 0, seq) },
        },
      };
    });
  },

  clear: () => set({ byConversation: {} }),
}));
