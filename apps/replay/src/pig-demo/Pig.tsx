/**
 * DRAFT pig, drawn by an agent at the designer's request as a stand-in. The designer is
 * redrawing the character; keep the `state` prop and replace the artwork.
 */
import type { PigState } from "@pigpen/core";

export function Pig({
  state,
  size = 64,
  title,
}: {
  state: PigState;
  size?: number;
  title?: string;
}) {
  const asleep = state === "asleep";
  return (
    <svg
      className={`pig pig--${state}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title ?? `Pig, ${state}`}
    >
      <g className="pig__body">
        {/* ears */}
        <path d="M14 20 L10 6 L24 14 Z" fill="var(--pig-pink-dark)" />
        <path d="M50 20 L54 6 L40 14 Z" fill="var(--pig-pink-dark)" />
        {/* head */}
        <circle cx="32" cy="34" r="22" fill="var(--pig-pink)" />
        {/* eyes */}
        {asleep ? (
          <>
            <path
              d="M20 29 q4 3 8 0"
              stroke="var(--pig-ink)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M36 29 q4 3 8 0"
              stroke="var(--pig-ink)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle cx="24" cy="29" r="2.6" fill="var(--pig-ink)" />
            <circle cx="40" cy="29" r="2.6" fill="var(--pig-ink)" />
          </>
        )}
        {/* snout */}
        <g className="pig__snout">
          <ellipse cx="32" cy="41" rx="9" ry="6.5" fill="var(--pig-pink-dark)" />
          <circle cx="29" cy="41" r="1.6" fill="var(--pig-ink)" />
          <circle cx="35" cy="41" r="1.6" fill="var(--pig-ink)" />
        </g>
        {/* mud */}
        {state === "muddy" && (
          <g fill="var(--pig-mud)">
            <path d="M12 40 q4 -6 9 -1 q2 5 -3 7 q-6 1 -6 -6 Z" />
            <circle cx="46" cy="22" r="4" />
            <circle cx="49" cy="44" r="3" />
            <path d="M24 52 q5 -4 10 0 q-2 4 -5 4 q-4 0 -5 -4 Z" />
          </g>
        )}
        {/* holding a card */}
        {state === "holding" && (
          <g className="pig__card">
            <rect
              x="38"
              y="44"
              width="20"
              height="14"
              rx="2"
              fill="var(--pig-card)"
              stroke="var(--pig-ink)"
              strokeWidth="1.2"
            />
            <path d="M42 49 h12 M42 53 h8" stroke="var(--pig-ink)" strokeWidth="1.2" />
          </g>
        )}
      </g>
      {/* water droplets */}
      {state === "hosed" && (
        <g className="pig__drops" fill="var(--pig-water)">
          <path d="M6 14 q3 5 0 8 q-3 -3 0 -8 Z" />
          <path d="M58 12 q3 5 0 8 q-3 -3 0 -8 Z" />
          <path d="M4 36 q3 5 0 8 q-3 -3 0 -8 Z" />
          <path d="M60 34 q3 5 0 8 q-3 -3 0 -8 Z" />
        </g>
      )}
      {/* sleeping z */}
      {asleep && (
        <text
          className="pig__z"
          x="50"
          y="12"
          fontSize="11"
          fontWeight="700"
          fill="var(--pig-ink-quiet)"
        >
          z
        </text>
      )}
      {/* sniffing lines */}
      {state === "sniffing" && (
        <g
          className="pig__sniff"
          stroke="var(--pig-ink-quiet)"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d="M16 50 l-6 3" />
          <path d="M48 50 l6 3" />
        </g>
      )}
    </svg>
  );
}
