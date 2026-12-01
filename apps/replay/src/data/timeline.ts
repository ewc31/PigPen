import {
  type Handoff,
  type LedgerEvent,
  mergeLedgers,
  parseHandoff,
  parseLedger,
  parsePenConfig,
  type PenConfig,
} from "@pigpen/core";

// Running totals now live in core so the status line and the replay agree.
export { receipts, type Receipts } from "@pigpen/core";

/** Raw files from a recorded `.pigpen/` folder, keyed by path inside it (e.g. "ledger/a.jsonl"). */
export type PenFiles = Record<string, string>;

export interface Session {
  config: PenConfig;
  handoffs: Handoff[];
  /** Every member's events, oldest first. */
  events: LedgerEvent[];
}

/** Turn a recorded `.pigpen/` folder into a replayable session. Pure: no fs, no fetch. */
export function loadSession(files: PenFiles): Session {
  const configText = files["pen.yaml"];
  if (!configText) throw new Error("recording has no pen.yaml");
  const ledgers = Object.entries(files)
    .filter(([p]) => /^ledger\/[^/]+\.jsonl$/.test(p))
    .map(([, text]) => parseLedger(text));
  const handoffs = Object.entries(files)
    .filter(([p]) => /^handoffs\/h-\d+.*\.md$/.test(p))
    .map(([, text]) => parseHandoff(text))
    .sort((x, y) => x.meta.id.localeCompare(y.meta.id));
  return { config: parsePenConfig(configText), handoffs, events: mergeLedgers(...ledgers) };
}
