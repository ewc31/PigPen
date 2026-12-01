import { pigState } from "@pigpen/core";
import { describe, expect, it } from "vitest";
import {
  answeredEvent,
  cleanedPrompt,
  DEMO_RULES,
  ME,
  partnerCard,
  preflightEvent,
  questionsFor,
  SCENARIOS,
  scoreOf,
} from "../src/pig-demo/sim";

const now = new Date("2026-12-01T10:00:00Z");

describe("pig demo script", () => {
  it("only refers to rules that exist, and gives an answer for every question", () => {
    for (const s of SCENARIOS) {
      for (const id of s.fired) expect(DEMO_RULES.map((r) => r.id)).toContain(id);
      for (const q of questionsFor(s.fired))
        expect(s.answers[q.id], `${s.id} ${q.id}`).toBeTruthy();
    }
  });

  it("matches the spec's weights", () => {
    expect(scoreOf(["R1", "R2", "R3", "R4"])).toBe(70);
    expect(questionsFor(["R1", "R2", "R3", "R4"]).map((r) => r.id)).toEqual(["R1", "R2", "R3"]);
    expect(questionsFor(["R4"])).toEqual([]);
  });

  it("keeps the clean prompt clean and every muddy one over the threshold", () => {
    for (const s of SCENARIOS) {
      expect(questionsFor(s.fired).length > 0, s.id).toBe(s.id !== "clean");
    }
  });

  it("builds the cleaned prompt with the product's template", () => {
    expect(cleanedPrompt("fix it", [{ ruleId: "R2", text: "tests pass" }])).toBe(
      "Done when: tests pass\n\nRequest: fix it",
    );
  });

  it("drives the real pig: muddy, hosed, then holding a card", () => {
    const fixIt = SCENARIOS[0]!;
    const asked = preflightEvent(fixIt, new Date(now.getTime() - 60_000));
    expect(pigState({ member: ME, events: [asked], handoffs: [], now }).state).toBe("muddy");
    const answered = answeredEvent(3, 0, now);
    expect(pigState({ member: ME, events: [asked, answered], handoffs: [], now }).state).toBe(
      "hosed",
    );
    expect(pigState({ member: ME, events: [], handoffs: [partnerCard(now)], now }).state).toBe(
      "holding",
    );
  });
});
