/**
 * The pig demo's script. Front end only: no rules run, no agent, nothing leaves the browser.
 *
 * Each scenario says which preflight rules *would* fire, using the weights and questions from
 * docs/pen-format.md (v0.2). The real rules are being written by hand in
 * packages/core/src/preflight/rules/; this file never decides whether a rule fires.
 *
 * Numbers in the panel come from the real `pigState()` and `receipts()` in @pigpen/core, fed
 * with ledger events this script writes, so the demo and the product count the same way.
 */
import {
  buildCleanedPrompt,
  type Handoff,
  type LedgerEvent,
  LedgerEventSchema,
  type Rule,
  type TemplateField,
} from "@pigpen/core";

export const THRESHOLD = 40;
export const ME = "a";

export interface DemoRule {
  id: string;
  name: string;
  weight: number;
  question: string;
  field: TemplateField;
  /** Plain-English explainer for the "Pig 101" section. */
  explain: string;
  /** A tip for the "Hose Down" section when this rule fires often for you. */
  tip: string;
}

export const DEMO_RULES: readonly DemoRule[] = [
  {
    id: "R1",
    name: "No clear goal",
    weight: 20,
    question: "What should be different when this is done?",
    field: "goal",
    explain: "The prompt is very short or doesn't say what to do.",
    tip: "Start with a verb and an outcome: “Add…”, “Fix… so that…”.",
  },
  {
    id: "R2",
    name: "No “done”",
    weight: 20,
    question: "How will we know it's done?",
    field: "done",
    explain: "Nothing says how to tell the work is finished.",
    tip: "End with a check: “…so the login test passes.”",
  },
  {
    id: "R9",
    name: "Bug with no evidence",
    weight: 20,
    question: "What did you expect, and what happened instead?",
    field: "context",
    explain: "Says something is broken but gives no error text or expected result.",
    tip: "Paste the error text and one line on what you expected.",
  },
  {
    id: "R3",
    name: "Vague pointer",
    weight: 15,
    question: "Which file or function do you mean?",
    field: "location",
    explain: "Says “it” or “this” without naming what.",
    tip: "Name the file or function instead of “it”.",
  },
  {
    id: "R4",
    name: "No location",
    weight: 15,
    question: "Where should the agent look first?",
    field: "location",
    explain: "No file, function or URL to start from, so the agent searches everywhere.",
    tip: "Name one file to start in. It saves the agent a search.",
  },
  {
    id: "R5",
    name: "Scope explosion",
    weight: 15,
    question: "Can we split this? Which part first?",
    field: "scope",
    explain: "Asks for everything at once.",
    tip: "One ask per prompt. Queue the rest.",
  },
  {
    id: "R10",
    name: "Vague quality words",
    weight: 15,
    question: "Better how? Name one thing that should look or work differently.",
    field: "done",
    explain: "“Better”, “cleaner”, “modern” with nothing to measure it by.",
    tip: "Swap “better” for one specific change, or link a reference.",
  },
  {
    id: "R7",
    name: "Risky with no limits",
    weight: 10,
    question: "Anything it must not touch, or data to keep?",
    field: "limits",
    explain: "Deletes, migrations, deploys, auth or payments with no stated limits.",
    tip: "Say what must not change before anything destructive.",
  },
  {
    id: "R11",
    name: "Huge paste",
    weight: 10,
    question: "Which part of this matters? Trim it to the lines the agent needs.",
    field: "context",
    explain: "A very long paste the agent has to read in full, every turn.",
    tip: "Paste the 10 lines around the error, not the whole log.",
  },
];

const byId = new Map(DEMO_RULES.map((r) => [r.id, r]));
export const ruleById = (id: string): DemoRule | undefined => byId.get(id);

export interface Scenario {
  id: string;
  /** Short chip label. */
  label: string;
  prompt: string;
  /** Lines of a pasted log, shown collapsed. */
  pasteLines?: number;
  /** Rule ids that would fire, per the spec. */
  fired: string[];
  /** Suggested answers, pre-filled in the bubble. Visitors can edit them. */
  answers: Record<string, string>;
  /** What the simulated agent does with the cleaned-up prompt. */
  reply: string[];
  /** What it does when sent as is. */
  asIsReply: string[];
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: "fix-it",
    label: "fix it",
    prompt: "fix it",
    fired: ["R1", "R2", "R3", "R4"],
    answers: {
      R1: "Logging in with a valid password should work again",
      R2: "The login test passes",
      R3: "handleLogin in src/routes/login.tsx",
    },
    reply: [
      "Reading src/routes/login.tsx …",
      "handleLogin compares the hashed password to the raw input. Fixing the comparison.",
      "Ran the login test: passing.",
    ],
    asIsReply: [
      "Searching 1,284 files for what “it” might be …",
      "Found 37 TODOs and 4 failing tests. Starting with the first one I found.",
    ],
  },
  {
    id: "better",
    label: "make the login page look better",
    prompt: "make the login page look better",
    fired: ["R2", "R10", "R4"],
    answers: {
      R2: "It matches the sign-up page's spacing and type",
      R10: "Bigger touch targets and one primary button",
      R4: "src/routes/login.tsx and styles/forms.css",
    },
    reply: [
      "Comparing login.tsx with the sign-up page …",
      "Matched spacing and type, raised targets to 44 px, kept one primary button.",
    ],
    asIsReply: [
      "Redesigning the login page: new colors, a gradient, an illustration, three button styles …",
      "Also refactored the form library while I was there.",
    ],
  },
  {
    id: "broken",
    label: "checkout is broken",
    prompt: "checkout is broken",
    fired: ["R9", "R2", "R4"],
    answers: {
      R9: "Clicking Pay shows a spinner forever; expected the receipt page",
      R2: "A test card payment reaches the receipt page",
      R4: "src/api/checkout.ts",
    },
    reply: [
      "Reading src/api/checkout.ts …",
      "The receipt redirect waits on a promise that never resolves. Fixed and added a test.",
    ],
    asIsReply: [
      "Checking 12 checkout-related files, the payment provider docs and the CSS …",
      "Not sure what's broken. Rewriting the checkout flow to be safe.",
    ],
  },
  {
    id: "paste",
    label: "pasted log + “fix it”",
    prompt: "here's the log, fix it",
    pasteLines: 240,
    fired: ["R2", "R3", "R11"],
    answers: {
      R2: "The nightly build goes green",
      R3: "The TypeError in build/bundle.ts",
      R11: "Lines 188-201, the TypeError and its stack",
    },
    reply: [
      "Reading 14 lines instead of 240 …",
      "bundle.ts passes undefined to resolvePath. Guarded it; build is green.",
    ],
    asIsReply: [
      "Reading all 240 lines of the log, again, on every turn …",
      "There are 3 warnings and 1 error. Fixing the warnings first.",
    ],
  },
  {
    id: "clean",
    label: "a clean prompt",
    prompt: "Add a retry with backoff to fetchUser in src/api/user.ts so the login test passes",
    fired: [],
    answers: {},
    reply: [
      "Reading src/api/user.ts …",
      "Added 3 retries with exponential backoff. Login test passes.",
    ],
    asIsReply: [],
  },
];

export const scoreOf = (fired: readonly string[]): number =>
  Math.min(
    100,
    fired.reduce((sum, id) => sum + (ruleById(id)?.weight ?? 0), 0),
  );

/** Up to 3 questions, highest weight first, only at or above the threshold. */
export function questionsFor(fired: readonly string[]): DemoRule[] {
  if (scoreOf(fired) < THRESHOLD) return [];
  return fired
    .map((id) => ruleById(id))
    .filter((r): r is DemoRule => Boolean(r))
    .sort((x, y) => y.weight - x.weight || x.id.localeCompare(y.id, "en", { numeric: true }))
    .slice(0, 3);
}

const asCoreRules: Rule[] = DEMO_RULES.map((r) => ({ ...r, fires: () => false }));

/** The cleaned prompt, built by the same fixed template as the product. */
export const cleanedPrompt = (prompt: string, answers: { ruleId: string; text: string }[]) =>
  buildCleanedPrompt(prompt, answers, asCoreRules);

const base = (at: Date) => ({
  ts: at.toISOString(),
  member: ME,
  tool: "claude-code",
  pigpen_tokens: 0,
});

export const preflightEvent = (s: Scenario, at: Date): LedgerEvent =>
  LedgerEventSchema.parse({
    ...base(at),
    event: "preflight",
    score_before: scoreOf(s.fired),
    rules: s.fired,
    questions: questionsFor(s.fired).length,
  });

export const answeredEvent = (answered: number, skipped: number, at: Date): LedgerEvent =>
  LedgerEventSchema.parse({ ...base(at), event: "answered", answered, skipped });

export const decidedEvent = (
  id: string,
  decision: "approved" | "rejected",
  at: Date,
): LedgerEvent =>
  LedgerEventSchema.parse({ ...base(at), event: "handoff_decided", handoff: id, decision, by: ME });

/** A card from the partner's agent, waiting for the visitor (member a) to approve it. */
export const partnerCard = (at: Date): Handoff => ({
  meta: {
    id: "h-001",
    from: "b",
    to: ME,
    created: at.toISOString(),
    status: "proposed",
    approved_by: null,
    criteria: ["AC2"],
    files: ["src/api/reset.ts", "src/api/reset.test.ts"],
  },
  body: {
    doneSoFar:
      "/api/reset issues a single-use token that expires in 30 minutes. Tests cover expiry and reuse.",
    doneMeans: "The “check your email” screen and the new-password page match the login styles.",
    watchOut: "Don't touch src/session/; the brief rules it out.",
  },
});
