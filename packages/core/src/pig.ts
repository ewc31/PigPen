/**
 * The pig companion's brain: turn the ledger and handoff cards into the pig's state and the
 * numbers its panel shows. Pure (no fs, no clock except `now`), so every surface — status line,
 * replay page, editor extension — shows the same pig for the same data.
 *
 * Spec: "Pig companion UX" in the plan doc. Only "muddy" may speak; every other state is a
 * quiet change of pose.
 */
import type { Handoff, LedgerEvent } from "./schemas.js";

/**
 * - asleep: nothing worth saying (the default)
 * - sniffing: a prompt is being checked right now. Only UIs that watch a check happen use it;
 *   `pigState` never returns it, because it reads finished events.
 * - muddy: your latest prompt scored at or above the threshold and is still fresh
 * - hosed: your last muddy prompt was just cleaned up (answered, or followed by a clean prompt)
 * - holding: a handoff card addressed to you is waiting for your approval
 */
export type PigState = "asleep" | "sniffing" | "muddy" | "hosed" | "holding";

export interface Receipts {
  prompts: number;
  questionsAsked: number;
  questionsAnswered: number;
  handoffs: number;
  handoffsApproved: number;
  reruns: number;
  reverts: number;
  pigpenTokens: number;
}

export interface PigStatus {
  state: PigState;
  member: string;
  /** Mud score of your latest checked prompt, if any. */
  lastScore: number | null;
  /** Questions from your latest prompt, while it is still muddy. */
  questionsPending: number;
  /** Ids of proposed cards addressed to you. */
  handoffsWaiting: string[];
  /** The rules that fire most for you, most frequent first (for the "Hose Down" tips). */
  topRules: { id: string; count: number }[];
  /** Your own totals. */
  receipts: Receipts;
}

export interface PigOptions {
  /** How long a muddy prompt stays muddy if nothing newer happens. Default 15 minutes. */
  muddyForMs?: number;
  /** How long the pig stays "hosed down" after a cleanup. Default 2 minutes. */
  hosedForMs?: number;
}

const MIN = 60_000;

/** Running totals after the first `upTo` events. */
export function receipts(events: readonly LedgerEvent[], upTo = events.length): Receipts {
  const r: Receipts = {
    prompts: 0,
    questionsAsked: 0,
    questionsAnswered: 0,
    handoffs: 0,
    handoffsApproved: 0,
    reruns: 0,
    reverts: 0,
    pigpenTokens: 0,
  };
  for (const e of events.slice(0, upTo)) {
    r.pigpenTokens += e.pigpen_tokens;
    switch (e.event) {
      case "preflight":
        r.prompts++;
        r.questionsAsked += e.questions;
        break;
      case "answered":
        r.questionsAnswered += e.answered;
        break;
      case "handoff_created":
        r.handoffs++;
        break;
      case "handoff_decided":
        if (e.decision === "approved") r.handoffsApproved++;
        break;
      case "rerun":
        r.reruns++;
        break;
      case "revert":
        r.reverts++;
        break;
    }
  }
  return r;
}

/**
 * Work out the pig for one member. `events` may hold every member's events in any order;
 * only `member`'s own count toward the state and totals.
 */
export function pigState(input: {
  member: string;
  events: readonly LedgerEvent[];
  handoffs: readonly Handoff[];
  now: Date;
  options?: PigOptions;
}): PigStatus {
  const { member, now } = input;
  const muddyFor = input.options?.muddyForMs ?? 15 * MIN;
  const hosedFor = input.options?.hosedForMs ?? 2 * MIN;
  const at = (e: LedgerEvent) => Date.parse(e.ts);
  const mine = input.events
    .filter((e) => e.member === member && at(e) <= now.getTime())
    .sort((x, y) => at(x) - at(y));

  const preflights = mine.filter((e) => e.event === "preflight");
  const last = preflights.at(-1);
  const lastMuddy = preflights.findLast((e) => e.questions > 0);
  const age = (e: LedgerEvent) => now.getTime() - at(e);

  // Cleaned up = after the last muddy prompt, you answered or sent a clean prompt.
  const cleanedAt = lastMuddy
    ? mine.find(
        (e) =>
          at(e) >= at(lastMuddy) &&
          e !== lastMuddy &&
          (e.event === "answered" || (e.event === "preflight" && e.questions === 0)),
      )
    : undefined;

  const handoffsWaiting = input.handoffs
    .filter((h) => h.meta.to === member && h.meta.status === "proposed")
    .map((h) => h.meta.id);

  let state: PigState = "asleep";
  if (last && last === lastMuddy && !cleanedAt && age(last) <= muddyFor) state = "muddy";
  else if (cleanedAt && age(cleanedAt) <= hosedFor) state = "hosed";
  else if (handoffsWaiting.length > 0) state = "holding";

  const counts = new Map<string, number>();
  for (const p of preflights) for (const id of p.rules) counts.set(id, (counts.get(id) ?? 0) + 1);
  const topRules = [...counts]
    .map(([id, count]) => ({ id, count }))
    .sort((x, y) => y.count - x.count || x.id.localeCompare(y.id, "en", { numeric: true }))
    .slice(0, 5);

  return {
    state,
    member,
    lastScore: last ? last.score_before : null,
    questionsPending: state === "muddy" && last ? last.questions : 0,
    handoffsWaiting,
    topRules,
    receipts: receipts(mine),
  };
}
