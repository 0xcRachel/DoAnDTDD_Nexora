import { beforeEach, describe, expect, it } from "vitest";

import { useReceiptStore } from "~/lib/receipts";

describe("receipt store", () => {
  beforeEach(() => {
    useReceiptStore.getState().clear();
  });

  it("records a read position per member", () => {
    useReceiptStore.getState().apply("c1", "u1", 5);
    expect(useReceiptStore.getState().byConversation).toEqual({ c1: { u1: 5 } });
  });

  it("never moves a read position backwards", () => {
    const { apply } = useReceiptStore.getState();
    apply("c1", "u1", 5);
    apply("c1", "u1", 3);
    expect(useReceiptStore.getState().byConversation.c1.u1).toBe(5);
  });

  it("advances a read position forwards", () => {
    const { apply } = useReceiptStore.getState();
    apply("c1", "u1", 5);
    apply("c1", "u1", 9);
    expect(useReceiptStore.getState().byConversation.c1.u1).toBe(9);
  });

  it("keeps members and conversations apart", () => {
    const { apply } = useReceiptStore.getState();
    apply("c1", "u1", 2);
    apply("c1", "u2", 4);
    apply("c2", "u1", 7);
    expect(useReceiptStore.getState().byConversation).toEqual({
      c1: { u1: 2, u2: 4 },
      c2: { u1: 7 },
    });
  });

  it("seeds from history without lowering a live position", () => {
    const { apply, seed } = useReceiptStore.getState();
    apply("c1", "u1", 8);
    seed("c1", "u1", 4);
    expect(useReceiptStore.getState().byConversation.c1.u1).toBe(8);
    seed("c1", "u2", 4);
    expect(useReceiptStore.getState().byConversation.c1.u2).toBe(4);
  });

  it("clears every conversation", () => {
    useReceiptStore.getState().apply("c1", "u1", 1);
    useReceiptStore.getState().clear();
    expect(useReceiptStore.getState().byConversation).toEqual({});
  });
});
