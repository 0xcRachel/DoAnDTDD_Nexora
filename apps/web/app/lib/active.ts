import { create } from "zustand";

interface ActiveChatState {
  id: string | null;
  set: (id: string | null) => void;
}

/**
 * The conversation currently on screen. Realtime handlers read this without
 * subscribing so an open chat never flashes an unread badge for a message the
 * reader is already looking at.
 */
export const useActiveChat = create<ActiveChatState>((set) => ({
  id: null,
  set: (id) => set({ id }),
}));
