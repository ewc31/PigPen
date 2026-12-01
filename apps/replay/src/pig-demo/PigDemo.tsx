/**
 * DRAFT "Meet the pig" demo, built by an agent at the designer's request so visitors can see
 * the pig before the real integrations ship. Front end only: scripted prompts, a simulated
 * agent, nothing leaves the browser. The designer is redesigning the pig, bubble and panel.
 */
import { type Handoff, type LedgerEvent, type PigState, pigState } from "@pigpen/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { Panel, type TabId } from "./Panel";
import { Pig } from "./Pig";
import {
  answeredEvent,
  cleanedPrompt,
  type DemoRule,
  decidedEvent,
  ME,
  partnerCard,
  preflightEvent,
  questionsFor,
  SCENARIOS,
  type Scenario,
  scoreOf,
} from "./sim";

type Line = { id: number; kind: "you" | "pigpen" | "agent" | "note"; text: string };
type Ask = { scenario: Scenario; questions: DemoRule[]; answers: Record<string, string> };

const STATES: { state: PigState; name: string; meaning: string }[] = [
  { state: "asleep", name: "Asleep", meaning: "The default. Nothing worth saying." },
  {
    state: "sniffing",
    name: "Sniffing",
    meaning: "Checking a prompt. Takes a moment, costs no tokens.",
  },
  {
    state: "muddy",
    name: "Muddy",
    meaning: "The only state that speaks: this prompt will waste tokens.",
  },
  {
    state: "hosed",
    name: "Hosed down",
    meaning: "You cleaned it up. A one-second shake, then back to sleep.",
  },
  {
    state: "holding",
    name: "Holding a card",
    meaning: "Your partner's agent handed you work to approve.",
  },
];

const LABEL: Record<PigState, string> = {
  asleep: "asleep",
  sniffing: "sniffing…",
  muddy: "muddy",
  hosed: "hosed down",
  holding: "holding a card",
};

const INTRO: Line = {
  id: 0,
  kind: "note",
  text: "A simulated agent session in a shop app. Pick a prompt below and watch the pig in the status bar.",
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PigDemo() {
  const [pig, setPig] = useState<PigState>("asleep");
  const [lines, setLines] = useState<Line[]>([INTRO]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [events, setEvents] = useState<LedgerEvent[]>([]);
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [snoozed, setSnoozed] = useState(false);
  const [panel, setPanel] = useState<TabId | null>(null);

  const run = useRef(0);
  const nextId = useRef(1);
  const handoffsRef = useRef<Handoff[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const firstAnswer = useRef<HTMLTextAreaElement>(null);

  const status = useMemo(
    () => pigState({ member: ME, events, handoffs, now: new Date() }),
    [events, handoffs],
  );

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [lines]);
  useEffect(() => {
    if (ask) firstAnswer.current?.focus();
  }, [ask]);

  const push = (kind: Line["kind"], text: string) =>
    setLines((l) => [...l, { id: nextId.current++, kind, text }]);
  const resting = (): PigState =>
    handoffsRef.current.some((h) => h.meta.to === ME && h.meta.status === "proposed")
      ? "holding"
      : "asleep";

  async function agentSays(reply: string[], token: number) {
    for (const text of reply) {
      await wait(reducedMotion() ? 250 : 750);
      if (run.current !== token) return;
      push("agent", text);
    }
    setBusy(false);
  }

  async function send(s: Scenario) {
    if (busy || ask) return;
    const token = ++run.current;
    setBusy(true);
    if (!reducedMotion()) {
      for (let i = 2; i <= s.prompt.length + 1; i += 2) {
        setInput(s.prompt.slice(0, i));
        await wait(16);
        if (run.current !== token) return;
      }
    }
    setInput("");
    push("you", s.pasteLines ? `${s.prompt}\n[pasted log · ${s.pasteLines} lines]` : s.prompt);
    setPig("sniffing");
    await wait(900);
    if (run.current !== token) return;

    setEvents((e) => [...e, preflightEvent(s, new Date())]);
    const score = scoreOf(s.fired);
    const questions = questionsFor(s.fired);
    push(
      "pigpen",
      `PigPen preflight · mud ${score}/100 · ${s.fired.length ? `flagged ${s.fired.join(" ")}` : "clean"}`,
    );

    if (questions.length > 0 && !snoozed) {
      setPig("muddy");
      setAsk({
        scenario: s,
        questions,
        answers: Object.fromEntries(questions.map((q) => [q.id, s.answers[q.id] ?? ""])),
      });
      setBusy(false);
      return;
    }
    if (questions.length > 0) push("note", "The pig is snoozed, so it stayed quiet.");
    setPig(resting());
    await agentSays(questions.length > 0 ? s.asIsReply : s.reply, token);
  }

  async function hoseDown() {
    if (!ask) return;
    const token = ++run.current;
    const answers = ask.questions.map((q) => ({ ruleId: q.id, text: ask.answers[q.id] ?? "" }));
    const answered = answers.filter((a) => a.text.trim()).length;
    setAsk(null);
    setBusy(true);
    setSkipped((n) => n + (answers.length - answered));
    setEvents((e) => [...e, answeredEvent(answered, answers.length - answered, new Date())]);
    push("pigpen", `Cleaned prompt:\n${cleanedPrompt(ask.scenario.prompt, answers)}`);
    setPig("hosed");
    await wait(1400);
    if (run.current !== token) return;
    setPig(resting());
    await agentSays(ask.scenario.reply, token);
  }

  async function sendAsIs(snooze: boolean) {
    if (!ask) return;
    const token = ++run.current;
    const n = ask.questions.length;
    setAsk(null);
    setBusy(true);
    setSkipped((s) => s + n);
    setEvents((e) => [...e, answeredEvent(0, n, new Date())]);
    if (snooze) setSnoozed(true);
    push(
      "note",
      snooze
        ? "Snoozed for an hour. The pig will stay quiet."
        : "Sent as is. The agent has to guess.",
    );
    setPig(resting());
    await agentSays(ask.scenario.asIsReply, token);
  }

  function partnerHandsOff() {
    if (handoffs.length > 0) return;
    const card = partnerCard(new Date());
    setHandoffs([card]);
    handoffsRef.current = [card];
    push(
      "note",
      "Your partner's agent (in Cursor) handed you card h-001. It's waiting for your approval.",
    );
    if (pig === "asleep") setPig("holding");
  }

  function decide(id: string, decision: "approved" | "rejected") {
    const next = handoffs.map((h) =>
      h.meta.id === id
        ? {
            ...h,
            meta: { ...h.meta, status: decision, approved_by: decision === "approved" ? ME : null },
          }
        : h,
    );
    setHandoffs(next);
    handoffsRef.current = next;
    setEvents((e) => [...e, decidedEvent(id, decision, new Date())]);
    push(
      "pigpen",
      `pigpen ${decision === "approved" ? "approve" : "reject"} ${id} → ${decision}${
        decision === "approved" ? ". Your agent can read it now, as a colleague's note." : "."
      }`,
    );
    if (pig === "holding") setPig("asleep");
  }

  function reset() {
    run.current++;
    setPig("asleep");
    setLines([INTRO]);
    setInput("");
    setBusy(false);
    setAsk(null);
    setEvents([]);
    setHandoffs([]);
    handoffsRef.current = [];
    setSkipped(0);
    setSnoozed(false);
    setPanel(null);
  }

  const statusText = [
    LABEL[pig],
    pig === "muddy" && status.lastScore !== null ? `mud ${status.lastScore}` : null,
    status.handoffsWaiting.length > 0 && pig !== "holding" ? "1 card waiting" : null,
    snoozed ? "snoozed" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="page">
      <header className="hero">
        <p className="eyebrow">PigPen · demo</p>
        <h1>Meet the pig</h1>
        <p className="hero__lead">
          It lives in your agent's status bar and stays asleep until a prompt is about to waste your
          tokens. Then it asks a few quick questions, and you can always say no.
        </p>
        <p className="hero__note">
          Front-end demo: scripted prompts and a simulated agent. Nothing leaves your browser.
        </p>
      </header>

      <div className={`stage ${panel ? "stage--panel" : ""}`}>
        <section className="term" aria-label="Simulated agent session">
          <div className="term__chrome">
            <span className="term__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="term__title">~/shop · agent session (simulated)</span>
            <button className="link term__reset" onClick={reset}>
              Reset
            </button>
          </div>

          <div className="term__log" ref={logRef} aria-live="polite">
            {lines.map((l) => (
              <div key={l.id} className={`line line--${l.kind}`}>
                {l.kind === "you" && <span className="line__who">›</span>}
                {l.kind === "agent" && <span className="line__who">agent</span>}
                {l.kind === "pigpen" && <span className="line__who">🐷</span>}
                <span className="line__text">{l.text}</span>
              </div>
            ))}
          </div>

          <div className="term__input" aria-hidden="true">
            <span className="line__who">›</span>
            <span>{input || <span className="term__placeholder">Pick a prompt below</span>}</span>
            <span className="caret" />
          </div>

          {ask && (
            <div className="bubble" role="dialog" aria-labelledby="bubble-title">
              <div className="bubble__head">
                <Pig state="muddy" size={40} />
                <div>
                  <p id="bubble-title" className="bubble__title">
                    This prompt's a bit muddy · mud {scoreOf(ask.scenario.fired)}/100
                  </p>
                  <p className="bubble__sub">
                    A few answers and your agent won't have to guess.{" "}
                    <button className="link" onClick={() => setPanel("pig101")}>
                      Why?
                    </button>
                  </p>
                </div>
              </div>
              {ask.questions.map((q, i) => (
                <label key={q.id} className="bubble__q">
                  <span>{q.question}</span>
                  <textarea
                    ref={i === 0 ? firstAnswer : undefined}
                    rows={1}
                    value={ask.answers[q.id] ?? ""}
                    onChange={(e) =>
                      setAsk({ ...ask, answers: { ...ask.answers, [q.id]: e.target.value } })
                    }
                  />
                </label>
              ))}
              <div className="row">
                <button className="btn btn--primary" onClick={hoseDown}>
                  Hose it down
                </button>
                <button className="btn" onClick={() => sendAsIs(false)}>
                  Send as is
                </button>
                <button className="btn btn--quiet" onClick={() => sendAsIs(true)}>
                  Not now
                </button>
              </div>
            </div>
          )}

          <div className="term__status">
            <button
              className="statusbar"
              onClick={() => setPanel(panel ? null : pig === "holding" ? "pen" : "trough")}
              aria-label={`PigPen: ${statusText}. Open panel`}
              aria-expanded={panel !== null}
            >
              <Pig state={pig} size={22} />
              <span>{statusText}</span>
            </button>
            <span className="term__hint">click the pig</span>
          </div>
        </section>

        {panel && (
          <Panel
            status={status}
            skipped={skipped}
            handoffs={handoffs}
            snoozed={snoozed}
            tab={panel}
            onTab={setPanel}
            onDecide={decide}
            onWake={() => setSnoozed(false)}
            onClose={() => setPanel(null)}
          />
        )}
      </div>

      <section className="tries" aria-label="Try a prompt">
        <h2>Try a prompt</h2>
        <div className="chips">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              className="chip"
              disabled={busy || ask !== null}
              onClick={() => send(s)}
            >
              {s.label}
            </button>
          ))}
          <button
            className="chip chip--alt"
            disabled={handoffs.length > 0}
            onClick={partnerHandsOff}
          >
            Partner hands off work
          </button>
        </div>
      </section>

      <section className="gallery" aria-label="The pig's states">
        <h2>Five states, one that speaks</h2>
        <ul className="gallery__list">
          {STATES.map((s) => (
            <li
              key={s.state}
              className={
                s.state === "muddy" ? "gallery__item gallery__item--loud" : "gallery__item"
              }
            >
              <Pig state={s.state} size={72} />
              <strong>{s.name}</strong>
              <span>{s.meaning}</span>
            </li>
          ))}
        </ul>
      </section>

      <footer className="foot">
        <a href="https://github.com/ewc31/PigPen">PigPen on GitHub</a> ·{" "}
        <a href={`${import.meta.env.BASE_URL}`}>Pen replay</a> · Draft pig, being redesigned.
      </footer>
    </div>
  );
}
