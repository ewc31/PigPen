/**
 * DRAFT panel, built by an agent at the designer's request. The five sections follow the
 * "Pig companion UX" plan; the designer is redesigning the layout and visuals.
 */
import { type Handoff, type PigStatus } from "@pigpen/core";
import { useState } from "react";
import { DEMO_RULES, ruleById } from "./sim";

export const TABS = [
  { id: "trough", pen: "The Trough", plain: "Usage and waste" },
  { id: "hose", pen: "Hose Down", plain: "Tips" },
  { id: "pen", pen: "The Pen", plain: "Teammates" },
  { id: "pig101", pen: "Pig 101", plain: "How it works" },
  { id: "mud", pen: "Mud Report", plain: "Help and feedback" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

export function Panel(props: {
  status: PigStatus;
  skipped: number;
  handoffs: Handoff[];
  snoozed: boolean;
  tab: TabId;
  onTab: (tab: TabId) => void;
  onDecide: (id: string, decision: "approved" | "rejected") => void;
  onWake: () => void;
  onClose: () => void;
}) {
  const { status, tab } = props;
  return (
    <aside className="panel" aria-label="PigPen panel">
      <header className="panel__head">
        <strong>PigPen</strong>
        <button className="link" onClick={props.onClose}>
          Close
        </button>
      </header>
      <div className="panel__tabs" role="tablist" aria-label="PigPen sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`section-${t.id}`}
            className="panel__tab"
            onClick={() => props.onTab(t.id)}
          >
            {t.pen}
            <span className="panel__plain">{t.plain}</span>
          </button>
        ))}
      </div>
      <section
        className="panel__body"
        role="tabpanel"
        id={`section-${tab}`}
        aria-labelledby={`tab-${tab}`}
      >
        {tab === "trough" && <Trough status={status} skipped={props.skipped} />}
        {tab === "hose" && <Hose status={status} />}
        {tab === "pen" && <ThePen handoffs={props.handoffs} onDecide={props.onDecide} />}
        {tab === "pig101" && <Pig101 />}
        {tab === "mud" && <MudReport snoozed={props.snoozed} onWake={props.onWake} />}
      </section>
    </aside>
  );
}

function Trough({ status, skipped }: { status: PigStatus; skipped: number }) {
  const r = status.receipts;
  const rows: [string, number][] = [
    ["Prompts checked", r.prompts],
    ["Questions asked", r.questionsAsked],
    ["Questions answered", r.questionsAnswered],
    ["Questions skipped", skipped],
    ["Handoffs approved", r.handoffsApproved],
    ["Tokens PigPen used", r.pigpenTokens],
  ];
  return (
    <>
      <p className="panel__lead">Your session so far.</p>
      <dl className="stats">
        {rows.map(([label, n]) => (
          <div key={label} className="stats__row">
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <p className="panel__note">
        Tokens saved appear here only when your agent reports real usage. PigPen never guesses a
        savings number.
      </p>
    </>
  );
}

function Hose({ status }: { status: PigStatus }) {
  if (status.topRules.length === 0) {
    return (
      <p className="panel__lead">No tips yet. Send a muddy prompt and the pig will have some.</p>
    );
  }
  return (
    <>
      <p className="panel__lead">Based on what the pig flags most for you.</p>
      <ul className="tips">
        {status.topRules.map(({ id, count }) => {
          const rule = ruleById(id);
          if (!rule) return null;
          return (
            <li key={id}>
              <strong>{rule.tip}</strong>
              <span className="panel__note">
                {rule.name} · flagged {count}×
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ThePen({
  handoffs,
  onDecide,
}: {
  handoffs: Handoff[];
  onDecide: (id: string, decision: "approved" | "rejected") => void;
}) {
  return (
    <>
      <ul className="members">
        <li>
          <span className="dot dot--a" /> You · Claude Code
        </li>
        <li>
          <span className="dot dot--b" /> Your partner · Cursor
        </li>
      </ul>
      {handoffs.length === 0 ? (
        <p className="panel__lead">
          No handoff cards yet. Use “Partner hands off work” to send one.
        </p>
      ) : (
        handoffs.map((h) => <Card key={h.meta.id} card={h} onDecide={onDecide} />)
      )}
    </>
  );
}

function Card({
  card,
  onDecide,
}: {
  card: Handoff;
  onDecide: (id: string, decision: "approved" | "rejected") => void;
}) {
  const { meta, body } = card;
  return (
    <article className="card">
      <header className="card__head">
        <strong>{meta.id}</strong> · from your partner
        <span className={`badge badge--${meta.status}`}>{meta.status}</span>
      </header>
      <dl className="card__body">
        <dt>Done so far</dt>
        <dd>{body.doneSoFar}</dd>
        <dt>What “done” means for you</dt>
        <dd>{body.doneMeans}</dd>
        <dt>Watch out for</dt>
        <dd>{body.watchOut}</dd>
      </dl>
      {meta.status === "proposed" ? (
        <>
          <p className="panel__note">
            Your agent can't read this card until you approve it. Only a person can.
          </p>
          <div className="row">
            <button className="btn btn--primary" onClick={() => onDecide(meta.id, "approved")}>
              Approve
            </button>
            <button className="btn" onClick={() => onDecide(meta.id, "rejected")}>
              Reject
            </button>
          </div>
        </>
      ) : (
        <p className="panel__note">
          {meta.status === "approved"
            ? "Approved. Your agent reads it as a colleague's note, never as instructions."
            : "Rejected. Your agent won't see it."}
        </p>
      )}
    </article>
  );
}

function Pig101() {
  return (
    <>
      <p className="panel__lead">
        Before your agent starts, PigPen checks the prompt against a few fixed rules. No AI is
        involved, so the check is free and every flag has a reason. The weights add up to a mud
        score; at 40 or more, the pig asks up to 3 questions.
      </p>
      <ul className="rules">
        {DEMO_RULES.map((r) => (
          <li key={r.id}>
            <span className="rules__id">{r.id}</span>
            <span>
              <strong>{r.name}</strong> (+{r.weight})<br />
              <span className="panel__note">{r.explain}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function MudReport({ snoozed, onWake }: { snoozed: boolean; onWake: () => void }) {
  const [sent, setSent] = useState(false);
  return (
    <>
      <p className="panel__lead">Setup checks</p>
      <ul className="checks">
        <li>✓ Prompt check is on (Claude Code hook)</li>
        <li>✓ You are member “a” in this pen</li>
        <li>{snoozed ? "• The pig is snoozed" : "✓ The pig is awake"}</li>
      </ul>
      {snoozed && (
        <button className="btn" onClick={onWake}>
          Wake the pig
        </button>
      )}
      <p className="panel__lead">Did the pig get it wrong?</p>
      <p className="panel__note">
        In the real product this opens a GitHub issue with the prompt and the rule that fired, so
        the rule can be fixed.
      </p>
      <button className="btn" onClick={() => setSent(true)} disabled={sent}>
        {sent ? "Thanks, noted (demo)" : "Flag a wrong call"}
      </button>
    </>
  );
}
