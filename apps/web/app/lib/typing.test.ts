import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTypingStore } from "~/lib/typing";

describe("typing store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useTypingStore.setState({ byConversation: {} });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("tracks who is typing in a conversation", () => {
    useTypingStore.getState().setTyping("c1", "u1", "Mai Anh", true);
    expect(useTypingStore.getState().byConversation.c1.u1).toMatchObject({ display_name: "Mai Anh" });
  });

  it("removes the entry on stop", () => {
    const store = useTypingStore.getState();
    store.setTyping("c1", "u1", "Mai Anh", true);
    store.setTyping("c1", "u1", "Mai Anh", false);
    expect(useTypingStore.getState().byConversation.c1).toEqual({});
  });

  it("expires an entry that stops being refreshed", () => {
    useTypingStore.getState().setTyping("c1", "u1", "Mai Anh", true);
    vi.advanceTimersByTime(6_000);
    expect(useTypingStore.getState().byConversation.c1).toEqual({});
  });

  it("keeps an entry that is refreshed before the timeout", () => {
    const store = useTypingStore.getState();
    store.setTyping("c1", "u1", "Mai Anh", true);
    vi.advanceTimersByTime(3_000);
    useTypingStore.getState().setTyping("c1", "u1", "Mai Anh", true);
    vi.advanceTimersByTime(3_000);
    expect(useTypingStore.getState().byConversation.c1.u1).toBeDefined();
  });

  it("clears one conversation without touching the others", () => {
    const store = useTypingStore.getState();
    store.setTyping("c1", "u1", "Mai Anh", true);
    store.setTyping("c2", "u2", "Bảo Long", true);
    store.clearConversation("c1");
    expect(useTypingStore.getState().byConversation).toEqual({
      c2: { u2: expect.objectContaining({ display_name: "Bảo Long" }) },
    });
  });
});
