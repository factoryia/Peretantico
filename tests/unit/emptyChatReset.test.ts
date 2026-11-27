import { describe, expect, it } from "vitest";
import { shouldResetStaleThreadOnEmptyChat } from "../../convex/ycloudBot.helpers";

describe("shouldResetStaleThreadOnEmptyChat", () => {
  it("resets when chat has no outbound messages and session still has stale flow data", () => {
    expect(
      shouldResetStaleThreadOnEmptyChat({
        createdFreshThread: false,
        lastOutboundContent: "",
        hasSessionServiceId: false,
        sessionData: {
          flow: {
            isPrioritized: false,
            priorityConfirmed: true,
            stage: "fields",
          },
        },
      })
    ).toBe(true);
  });

  it("resets when chat has no outbound messages and thread is older than the first visible message", () => {
    const now = Date.now();
    expect(
      shouldResetStaleThreadOnEmptyChat({
        createdFreshThread: false,
        lastOutboundContent: "",
        hasSessionServiceId: false,
        sessionData: {},
        threadCreatedAt: now - 10 * 60_000,
        oldestVisibleMessageAt: now,
      })
    ).toBe(true);
  });

  it("does not reset when thread was just created in this turn", () => {
    expect(
      shouldResetStaleThreadOnEmptyChat({
        createdFreshThread: true,
        lastOutboundContent: "",
        hasSessionServiceId: true,
        sessionData: { flow: { stage: "fields" } },
      })
    ).toBe(false);
  });

  it("does not reset when chat already has outbound messages", () => {
    const now = Date.now();
    expect(
      shouldResetStaleThreadOnEmptyChat({
        createdFreshThread: false,
        lastOutboundContent: "Por favor indícame la dirección del predio.",
        hasSessionServiceId: true,
        sessionData: { flow: { stage: "fields" } },
        threadCreatedAt: now - 10 * 60_000,
        oldestVisibleMessageAt: now,
      })
    ).toBe(false);
  });

  it("does not reset on rapid back-to-back messages on a brand-new thread", () => {
    const now = Date.now();
    expect(
      shouldResetStaleThreadOnEmptyChat({
        createdFreshThread: false,
        lastOutboundContent: "",
        hasSessionServiceId: false,
        sessionData: {},
        threadCreatedAt: now - 5_000,
        oldestVisibleMessageAt: now,
      })
    ).toBe(false);
  });
});
