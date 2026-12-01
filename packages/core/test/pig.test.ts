import { describe, expect, it } from "vitest";
import { type Handoff, type LedgerEvent, LedgerEventSchema, pigState } from "@pigpen/core";

const now = new Date("2026-12-01T10:00:00Z");
const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
const ev = (e: Record<string, unknown>): LedgerEvent =>
  LedgerEventSchema.parse({ member: "a", tool: "claude-code", ...e });
const muddy = (min: number, rules = ["R1", "R3"]) =>
  ev({ ts: ago(min), event: "preflight", score_before: 50, rules, questions: 2 });
const clean = (min: number) =>
  ev({ ts: ago(min), event: "preflight", score_before: 10, rules: ["R4"], questions: 0 });
const card = (to: string, status: Handoff["meta"]["status"]): Handoff => ({
  meta: {
    id: "h-001",
    from: "b",
    to,
    created: ago(30),
    status,
    approved_by: null,
    criteria: [],
    files: [],
  },
  body: { doneSoFar: "", doneMeans: "", watchOut: "" },
});
const pig = (events: LedgerEvent[], handoffs: Handoff[] = []) =>
  pigState({ member: "a", events, handoffs, now });

describe("pigState", () => {
  it("sleeps with no history", () => {
    expect(pig([])).toMatchObject({ state: "asleep", lastScore: null, questionsPending: 0 });
  });

  it("is muddy right after a flagged prompt, with the questions pending", () => {
    expect(pig([muddy(1)])).toMatchObject({ state: "muddy", lastScore: 50, questionsPending: 2 });
  });

  it("stops being muddy once the prompt goes stale", () => {
    expect(pig([muddy(20)]).state).toBe("asleep");
  });

  it("is hosed down after the person answers, then goes back to sleep", () => {
    const answered = ev({ ts: ago(1), event: "answered", answered: 2, skipped: 0 });
    expect(pig([muddy(3), answered]).state).toBe("hosed");
    const longAgo = ev({ ts: ago(10), event: "answered", answered: 2, skipped: 0 });
    expect(pig([muddy(12), longAgo]).state).toBe("asleep");
  });

  it("is hosed down when a clean prompt follows a muddy one", () => {
    expect(pig([muddy(3), clean(1)])).toMatchObject({ state: "hosed", lastScore: 10 });
  });

  it("stays asleep for clean prompts with no muddy one before", () => {
    expect(pig([clean(1)]).state).toBe("asleep");
  });

  it("holds a card addressed to you, but muddy wins", () => {
    expect(pig([], [card("a", "proposed")])).toMatchObject({
      state: "holding",
      handoffsWaiting: ["h-001"],
    });
    expect(pig([muddy(1)], [card("a", "proposed")]).state).toBe("muddy");
    expect(pig([], [card("b", "proposed")]).state).toBe("asleep");
    expect(pig([], [card("a", "approved")]).state).toBe("asleep");
  });

  it("ignores other members' prompts and future events", () => {
    expect(pig([{ ...muddy(1), member: "b" }]).state).toBe("asleep");
    expect(pig([muddy(-5)]).state).toBe("asleep");
  });

  it("ranks the rules that fire most for you", () => {
    const status = pig([muddy(30, ["R3", "R1"]), muddy(20, ["R3"]), clean(10)]);
    expect(status.topRules).toEqual([
      { id: "R3", count: 2 },
      { id: "R1", count: 1 },
      { id: "R4", count: 1 },
    ]);
    expect(status.receipts).toMatchObject({ prompts: 3, questionsAsked: 4 });
  });
});
