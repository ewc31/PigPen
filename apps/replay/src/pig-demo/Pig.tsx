/**
 * The PigPen pig: an original character drawn for this repo (Apache-2.0 like the rest of it).
 * A chubby, peachy pig sitting down, with folded pig ears, rosy cheeks, cloven hooves and a curly tail. No mouth.
 * Agent-drawn draft at the designer's request; the designer refines it from here.
 *
 * Each state layers on top of the same pig: closed eyes and a "z" (asleep), sniff lines
 * (sniffing), mud (muddy), water drops (hosed), a card (holding).
 */
import type { PigState } from "@pigpen/core";

const LINE = "var(--pig-line)";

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
  const stroke = { stroke: LINE, strokeWidth: 1.6, strokeLinejoin: "round" as const };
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
        {/* curly tail, on the right */}
        <path
          d="M47 47 c5 -1 7 -5 4 -7 c-2 -1 -4 1 -2 3 c2 2 6 0 7 -3"
          fill="none"
          stroke={LINE}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* sitting body: pear-shaped, heavier at the bottom */}
        <path
          d="M22 37 C18 41 15 49 15.5 54.5 C16 59 21 60.5 32 60.5 C43 60.5 48 59 48.5 54.5 C49 49 46 41 42 37 Z"
          fill="var(--pig-pink)"
          {...stroke}
        />
        {/* hind feet, peeking out at the sides */}
        <path
          d="M12.5 60.5 Q12.5 56 16.5 56 Q20.5 56 20.5 60.5 Z"
          fill="var(--pig-hoof)"
          {...stroke}
        />
        <path
          d="M43.5 60.5 Q43.5 56 47.5 56 Q51.5 56 51.5 60.5 Z"
          fill="var(--pig-hoof)"
          {...stroke}
        />
        <path d="M16.5 57.5 V60.5 M47.5 57.5 V60.5" stroke={LINE} strokeWidth="1.2" />
        {/* front legs with cloven hooves: two toes and a dent in the middle */}
        <path
          d="M24.5 56 V52.5 Q24.5 49.5 27.7 49.5 Q30.9 49.5 30.9 52.5 V56"
          fill="var(--pig-pink)"
          {...stroke}
        />
        <path
          d="M24.5 55.5 H30.9 V58.5 Q30.9 60.5 29.3 60.5 Q27.7 60.5 27.7 57.6 Q27.7 60.5 26.1 60.5 Q24.5 60.5 24.5 58.5 Z"
          fill="var(--pig-hoof)"
          {...stroke}
        />
        <path d="M27.7 55.5 V57.6" stroke={LINE} strokeWidth="1.3" />
        <path
          d="M33.1 56 V52.5 Q33.1 49.5 36.3 49.5 Q39.5 49.5 39.5 52.5 V56"
          fill="var(--pig-pink)"
          {...stroke}
        />
        <path
          d="M33.1 55.5 H39.5 V58.5 Q39.5 60.5 37.9 60.5 Q36.3 60.5 36.3 57.6 Q36.3 60.5 34.7 60.5 Q33.1 60.5 33.1 58.5 Z"
          fill="var(--pig-hoof)"
          {...stroke}
        />
        <path d="M36.3 55.5 V57.6" stroke={LINE} strokeWidth="1.3" />

        {/* ears that rise from the head, then fold forward at the tip */}
        <path
          d="M15 16 C13 11 13 6.5 15 4 L25 6 C26 7 26.5 8 26 10 Z"
          fill="var(--pig-inner)"
          {...stroke}
        />
        <path
          d="M49 16 C51 11 51 6.5 49 4 L39 6 C38 7 37.5 8 38 10 Z"
          fill="var(--pig-inner)"
          {...stroke}
        />
        <path d="M15 4 C12 6 10 9.5 9 14 C14 12 20 8.5 25 6 Z" fill="var(--pig-pink)" {...stroke} />
        <path
          d="M49 4 C52 6 54 9.5 55 14 C50 12 44 8.5 39 6 Z"
          fill="var(--pig-pink)"
          {...stroke}
        />

        {/* head */}
        <ellipse cx="32" cy="25" rx="18" ry="16" fill="var(--pig-pink)" {...stroke} />

        {/* cheeks */}
        <ellipse cx="19.5" cy="30" rx="3.6" ry="2.4" fill="var(--pig-blush)" opacity="0.75" />
        <ellipse cx="44.5" cy="30" rx="3.6" ry="2.4" fill="var(--pig-blush)" opacity="0.75" />

        {/* eyes */}
        {asleep ? (
          <>
            <path
              d="M21.5 23 q3 2.6 6 0"
              fill="none"
              stroke={LINE}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M36.5 23 q3 2.6 6 0"
              fill="none"
              stroke={LINE}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <ellipse cx="24.5" cy="22.5" rx="2.3" ry="2.8" fill={LINE} />
            <ellipse cx="39.5" cy="22.5" rx="2.3" ry="2.8" fill={LINE} />
            <circle cx="25.3" cy="21.5" r="0.8" fill="#fff" />
            <circle cx="40.3" cy="21.5" r="0.8" fill="#fff" />
          </>
        )}

        {/* snout */}
        <g className="pig__snout">
          <rect
            x="25.5"
            y="27"
            width="13"
            height="9"
            rx="4.5"
            fill="var(--pig-snout)"
            {...stroke}
          />
          <ellipse cx="29.5" cy="31.5" rx="1.2" ry="1.7" fill={LINE} />
          <ellipse cx="34.5" cy="31.5" rx="1.2" ry="1.7" fill={LINE} />
        </g>

        {/* mud splats */}
        {state === "muddy" && (
          <g fill="var(--pig-mud)">
            <path d="M14 26 q2 -5 6 -2 q2 3 -1 6 q-4 2 -5 -4 Z" />
            <circle cx="44" cy="14" r="2.4" />
            <path d="M38 47 q4 -3 7 0 q1 4 -3 5 q-4 0 -4 -5 Z" />
            <ellipse cx="18" cy="52" rx="2.6" ry="1.8" />
            <circle cx="22" cy="44" r="1.6" />
          </g>
        )}

        {/* holding a card */}
        {state === "holding" && (
          <g className="pig__card">
            <rect
              x="39"
              y="45"
              width="19"
              height="13"
              rx="2"
              fill="var(--pig-card)"
              stroke={LINE}
              strokeWidth="1.3"
            />
            <path
              d="M42.5 49.5 h12 M42.5 53.5 h8"
              stroke={LINE}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>

      {/* water drops */}
      {state === "hosed" && (
        <g className="pig__drops" fill="var(--pig-water)">
          <path d="M4 21 q3 5 0 8 q-3 -3 0 -8 Z" />
          <path d="M60 19 q3 5 0 8 q-3 -3 0 -8 Z" />
          <path d="M5 39 q3 5 0 8 q-3 -3 0 -8 Z" />
          <path d="M59 32 q3 5 0 8 q-3 -3 0 -8 Z" />
        </g>
      )}

      {/* sleeping z */}
      {asleep && (
        <text
          className="pig__z"
          x="52"
          y="22"
          fontSize="11"
          fontWeight="700"
          fill="var(--pig-ink-quiet)"
        >
          z
        </text>
      )}

      {/* sniffing lines */}
      {state === "sniffing" && (
        <g stroke="var(--pig-ink-quiet)" strokeWidth="1.5" strokeLinecap="round">
          <path d="M11 29 l-5 -2" />
          <path d="M11 33 l-5 2" />
          <path d="M53 29 l5 -2" />
          <path d="M53 33 l5 2" />
        </g>
      )}
    </svg>
  );
}
