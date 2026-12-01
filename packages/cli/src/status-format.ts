/**
 * HUMAN-OWNED (designer): how the pig looks in Claude Code's status line.
 *
 * The status line shows one line of text and supports ANSI colours, so this is where the pig's
 * text form lives: pick an emoji or a few characters per state, and decide what (if anything)
 * sits beside it. What's here is a deliberately bare placeholder that proves the data flows.
 *
 * You get a `PigStatus` (see packages/core/src/pig.ts): state, last mud score, questions
 * pending, handoffs waiting, top rules and totals. Keep it short — the status line shares the
 * bottom of the screen — and make sure it still reads with no colour.
 */
import type { PigStatus } from "@pigpen/core";

export function formatStatusLine(status: PigStatus): string {
  const parts = [`pigpen: ${status.state}`];
  if (status.lastScore !== null) parts.push(`mud ${status.lastScore}`);
  if (status.handoffsWaiting.length > 0)
    parts.push(`${status.handoffsWaiting.length} card(s) waiting`);
  return parts.join(" · ");
}
