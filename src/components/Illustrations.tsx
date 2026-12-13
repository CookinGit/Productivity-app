"use client";

import React from "react";

const INK = "#2B2A33";

// Round trig output so server and client markup match exactly.
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ logo */

export function Logo({ size = 42 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <defs>
        <linearGradient id="lg-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF3DC" />
          <stop offset="100%" stopColor="#FFE3C6" />
        </linearGradient>
        <linearGradient id="lg-sun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFD452" />
          <stop offset="100%" stopColor="#FF7A59" />
        </linearGradient>
        <linearGradient id="lg-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4FD1C5" />
          <stop offset="100%" stopColor="#2AA79B" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="url(#lg-bg)" />
      <g stroke={INK} strokeWidth="1.7" strokeLinecap="round">
        <path d="M24 8v3M13 12l2 2M35 12l-2 2M8 21h3M37 21h3" />
      </g>
      <circle cx="24" cy="23" r="7.4" fill="url(#lg-sun)" stroke={INK} strokeWidth="1.7" />
      <path d="M5 38q7-12 13-6 4-7 8-1 6-9 12 1l5 6z" fill="url(#lg-hill)" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="21.6" cy="22" r="0.9" fill={INK} />
      <circle cx="26.4" cy="22" r="0.9" fill={INK} />
      <path d="M22 25.4q2 1.8 4 0" stroke={INK} strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ------------------------------------------------------------------ mascot */

type Mood = "happy" | "proud" | "sleepy" | "cheer";

export function SunMascot({ size = 120, mood = "happy" }: { size?: number; mood?: Mood }) {
  const eyes = mood === "sleepy" ? "sleep" : "open";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden className="anim-float">
      <defs>
        <radialGradient id="m-body" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FFE27A" />
          <stop offset="60%" stopColor="#FFC93C" />
          <stop offset="100%" stopColor="#FF9A4D" />
        </radialGradient>
      </defs>
      <g className="anim-spin" style={{ transformOrigin: "60px 60px" }}>
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const x1 = r2(60 + Math.cos(a) * 34);
          const y1 = r2(60 + Math.sin(a) * 34);
          const x2 = r2(60 + Math.cos(a) * 45);
          const y2 = r2(60 + Math.sin(a) * 45);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="3.4" strokeLinecap="round" opacity={0.9} />;
        })}
      </g>
      <circle cx="60" cy="60" r="33" fill="url(#m-body)" stroke={INK} strokeWidth="3.6" />
      <circle cx="44" cy="70" r="5" fill="#FF8E6B" opacity="0.55" />
      <circle cx="76" cy="70" r="5" fill="#FF8E6B" opacity="0.55" />
      {eyes === "open" ? (
        <g>
          <ellipse cx="49" cy="55" rx="3.3" ry="4.4" fill={INK} className="anim-blink" />
          <ellipse cx="71" cy="55" rx="3.3" ry="4.4" fill={INK} className="anim-blink" />
        </g>
      ) : (
        <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M45 56q4-4 8 0" />
          <path d="M67 56q4-4 8 0" />
        </g>
      )}
      {mood === "proud" ? (
        <path d="M49 68q11 9 22 0" stroke={INK} strokeWidth="3.2" strokeLinecap="round" fill="none" />
      ) : mood === "cheer" ? (
        <ellipse cx="60" cy="70" rx="7" ry="8" fill={INK} />
      ) : (
        <path d="M52 67q8 7 16 0" stroke={INK} strokeWidth="3.2" strokeLinecap="round" fill="none" />
      )}
      <g stroke={INK} strokeWidth="3.6" strokeLinecap="round" fill="none">
        <path d="M27 62q-7-2-8-9" />
        <path d="M93 62q7-2 8-9" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ hero scene */

export function HillScene() {
  return (
    <svg className="hero-art" viewBox="0 0 900 220" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="hs-sun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE27A" />
          <stop offset="100%" stopColor="#FFB347" />
        </linearGradient>
        <linearGradient id="hs-hill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8FE3C9" />
          <stop offset="100%" stopColor="#5DC9AE" />
        </linearGradient>
        <linearGradient id="hs-hill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#63D2BE" />
          <stop offset="100%" stopColor="#33AE9E" />
        </linearGradient>
      </defs>

      {/* clouds */}
      <g fill="#FFFFFF" opacity="0.9">
        <g className="anim-drift-slow">
          <ellipse cx="660" cy="46" rx="42" ry="17" />
          <ellipse cx="690" cy="38" rx="26" ry="16" />
          <ellipse cx="632" cy="40" rx="22" ry="13" />
        </g>
        <g className="anim-drift" opacity="0.75">
          <ellipse cx="820" cy="86" rx="30" ry="12" />
          <ellipse cx="842" cy="80" rx="18" ry="11" />
        </g>
        <g className="anim-drift-slow" opacity="0.65">
          <ellipse cx="300" cy="94" rx="34" ry="13" />
          <ellipse cx="322" cy="88" rx="19" ry="11" />
        </g>
      </g>

      {/* sun */}
      <g className="anim-float-slow">
        <circle cx="556" cy="54" r="26" fill="url(#hs-sun)" stroke={INK} strokeWidth="3" />
        <g stroke={INK} strokeWidth="3" strokeLinecap="round">
          <path d="M556 18v-5M556 90v5M520 54h-5M592 54h5M531 29l-4-4M581 79l4 4M581 29l4-4M531 79l-4 4" />
        </g>
      </g>

      {/* birds */}
      <g stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.6">
        <path d="M700 112q6-6 12 0M712 112q6-6 12 0" className="anim-float" />
        <path d="M360 66q5-5 10 0M370 66q5-5 10 0" className="anim-float-slow" />
      </g>

      {/* hills */}
      <path d="M-20 210q120-90 240-46t250 8 200-52 260 30v70H-20z" fill="url(#hs-hill1)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M240 220q110-72 210-40t190 0 190-58v118H240z" fill="url(#hs-hill2)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />

      {/* trees + houses */}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <g className="anim-sway">
          <path d="M700 190v-22" />
          <circle cx="700" cy="160" r="15" fill="#7BD389" />
        </g>
        <g className="anim-sway" style={{ animationDelay: "0.6s" }}>
          <path d="M760 194v-16" />
          <circle cx="760" cy="174" r="11" fill="#7BD389" />
        </g>
        <g fill="#FFEAD1">
          <rect x="286" y="172" width="34" height="26" rx="3" />
          <path d="M280 172l23-16 23 16z" fill="#FF9E7D" />
          <rect x="298" y="184" width="10" height="14" rx="2" fill="#FFC93C" />
        </g>
      </g>

      {/* flowers */}
      <g fill="#FFF3C4" stroke={INK} strokeWidth="1.8">
        <circle cx="120" cy="196" r="4" />
        <circle cx="146" cy="204" r="3" />
        <circle cx="600" cy="200" r="3.5" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ streak flame */

export function Flame({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="anim-flame">
      <defs>
        <linearGradient id="fl-g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FF7A59" />
          <stop offset="55%" stopColor="#FFA53C" />
          <stop offset="100%" stopColor="#FFD452" />
        </linearGradient>
      </defs>
      <path
        d="M24 4c5 8 14 12 14 23a14 14 0 01-28 0c0-6 3-9 6-13 1 4 3 6 5 7 0-7 1-12 3-17z"
        fill="url(#fl-g)"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M24 24c3 4 6 6 6 11a7 7 0 01-14 0c0-4 2-6 4-8 1 2 2 3 3 3 0-3 1-5 1-6z" fill="#FFF0B8" opacity="0.92" />
    </svg>
  );
}

/* ------------------------------------------------------------------ plant stages */

export function Plant({ stage = 0, size = 96 }: { stage?: number; size?: number }) {
  const leaves = Math.max(0, Math.min(6, stage));
  return (
    <svg width={size} height={size} viewBox="0 0 96 110" aria-hidden>
      <defs>
        <linearGradient id="pl-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8FE3C9" />
          <stop offset="100%" stopColor="#3FAF8F" />
        </linearGradient>
        <linearGradient id="pl-pot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFC08A" />
          <stop offset="100%" stopColor="#E8834F" />
        </linearGradient>
      </defs>
      <path d="M48 84V44" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <g className="anim-sway" style={{ transformOrigin: "48px 84px" }}>
        {[
          { x: 30, y: 52, r: -32 },
          { x: 66, y: 56, r: 32 },
          { x: 34, y: 36, r: -22 },
          { x: 62, y: 30, r: 22 },
          { x: 48, y: 22, r: 0 },
          { x: 40, y: 66, r: -40 },
        ].slice(0, leaves).map((l, i) => (
          <ellipse
            key={i}
            cx={l.x}
            cy={l.y}
            rx="11"
            ry="7.5"
            fill="url(#pl-leaf)"
            stroke={INK}
            strokeWidth="2.4"
            transform={`rotate(${l.r} ${l.x} ${l.y})`}
          />
        ))}
      </g>
      <path d="M31 84h34l-5 20a4 4 0 01-4 3H40a4 4 0 01-4-3z" fill="url(#pl-pot)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M29 84h38" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ pomodoro buddy */

export function TomatoFocus({ size = 132, running = false }: { size?: number; running?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 140 140" aria-hidden className={running ? "anim-float" : ""}>
      <defs>
        <radialGradient id="tm-body" cx="34%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#FF9C82" />
          <stop offset="60%" stopColor="#FF7A59" />
          <stop offset="100%" stopColor="#E04F2E" />
        </radialGradient>
      </defs>
      <g className="anim-sway" style={{ transformOrigin: "70px 60px" }}>
        <path d="M70 30c-6-10-2-18 4-22 2 8 6 12 12 14-3 6-8 9-16 8z" fill="#5DBB63" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      </g>
      <circle cx="70" cy="76" r="42" fill="url(#tm-body)" stroke={INK} strokeWidth="3.4" />
      {/* headphones */}
      <path d="M28 74a42 42 0 0184 0" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <rect x="20" y="66" width="13" height="22" rx="6" fill="#FFC93C" stroke={INK} strokeWidth="2.8" />
      <rect x="107" y="66" width="13" height="22" rx="6" fill="#FFC93C" stroke={INK} strokeWidth="2.8" />
      {/* face */}
      {running ? (
        <g>
          <path d="M54 72q5-5 10 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M76 72q5-5 10 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g fill={INK}>
          <ellipse cx="59" cy="74" rx="3.2" ry="4.4" className="anim-blink" />
          <ellipse cx="81" cy="74" rx="3.2" ry="4.4" className="anim-blink" />
        </g>
      )}
      <path d="M63 88q7 6 14 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      {running && (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.5">
          <path d="M112 34c4 4 4 10 0 14" fill="none" className="anim-twinkle" />
          <path d="M120 28c6 6 6 16 0 22" fill="none" className="anim-twinkle" style={{ animationDelay: "0.8s" }} />
        </g>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ empty state */

export function EmptyPot({ size = 110 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden className="anim-float-slow">
      <ellipse cx="60" cy="104" rx="30" ry="6" fill="rgba(43,42,51,0.09)" />
      <path d="M42 66h36l-5 26a5 5 0 01-5 4H52a5 5 0 01-5-4z" fill="#FFC08A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M39 66h42" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M60 66V46" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <g className="anim-sway" style={{ transformOrigin: "60px 66px" }}>
        <ellipse cx="50" cy="46" rx="9" ry="6" fill="#8FE3C9" stroke={INK} strokeWidth="2.4" transform="rotate(-30 50 46)" />
        <ellipse cx="70" cy="42" rx="9" ry="6" fill="#8FE3C9" stroke={INK} strokeWidth="2.4" transform="rotate(28 70 42)" />
      </g>
      <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.5">
        <path d="M28 40l6 6M28 46l6-6" />
        <path d="M90 28l5 5M90 33l5-5" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ quadrant art */

export function QuadArt({ kind }: { kind: "do" | "schedule" | "delegate" | "delete" }) {
  const common = { stroke: INK, strokeWidth: 2.4, strokeLinecap: "round" as const, fill: "none" };
  if (kind === "do")
    return (
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden className="anim-flame">
        <path d="M16 4c3 6 9 8 9 15a9 9 0 01-18 0c0-4 2-6 4-8 1 3 2 4 3 4 0-4 1-7 2-11z" fill="#FFC93C" stroke={INK} strokeWidth="2.2" />
      </svg>
    );
  if (kind === "schedule")
    return (
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect x="4" y="7" width="24" height="21" rx="5" fill="#B9D9FF" stroke={INK} strokeWidth="2.2" />
        <path d="M4 13h24M11 4v5M21 4v5" {...common} />
        <circle cx="16" cy="20" r="2.4" fill={INK} />
      </svg>
    );
  if (kind === "delegate")
    return (
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden className="anim-float-slow">
        <path d="M3 15L29 5l-8 22-6-9z" fill="#E4D9FF" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M15 18l14-13" {...common} />
      </svg>
    );
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
      <path d="M7 9h18l-2 17a4 4 0 01-4 3h-6a4 4 0 01-4-3z" fill="#FFD3C6" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 9V6a4 4 0 018 0v3M5 12h22" {...common} />
    </svg>
  );
}

/* ------------------------------------------------------------------ nav icons */

export function NavIcon({ name, active = false }: { name: string; active?: boolean }) {
  const s = { stroke: INK, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  switch (name) {
    case "today":
      return (
        <svg viewBox="0 0 32 32" className="nav-icon" aria-hidden>
          <circle cx="16" cy="17" r="8.4" fill={active ? "#FFC93C" : "#FFE9A8"} stroke={INK} strokeWidth="1.9" />
          <g {...s}>
            <path d="M16 4v2.6M16 27.4V30M5 17h2.6M24.4 17H27M8.6 9.6l1.8 1.8M21.6 22.6l1.8 1.8M23.4 9.6l-1.8 1.8M10.4 22.6l-1.8 1.8" />
            <path d="M13.4 15.6q1.2-1.2 2.4 0M18.2 15.6q1.2-1.2 2.4 0" />
            <path d="M14.6 20q1.6 1.6 3.2 0" />
          </g>
        </svg>
      );
    case "tasks":
      return (
        <svg viewBox="0 0 32 32" className="nav-icon" aria-hidden>
          <rect x="6" y="4.5" width="20" height="24" rx="5" fill={active ? "#FFD9CC" : "#FFF1E8"} stroke={INK} strokeWidth="1.9" />
          <g {...s}>
            <path d="M11 11.5l1.8 1.8 3-3.4" />
            <path d="M18 12h5M11 19l1.8 1.8 3-3.4M18 19.6h5" />
          </g>
        </svg>
      );
    case "calendar":
      return (
        <svg viewBox="0 0 32 32" className="nav-icon" aria-hidden>
          <rect x="4.5" y="7" width="23" height="21" rx="5" fill={active ? "#C9F0EA" : "#E7FAF6"} stroke={INK} strokeWidth="1.9" />
          <g {...s}>
            <path d="M4.5 13h23M11 4v5M21 4v5" />
          </g>
          <g fill={INK}>
            <circle cx="11" cy="18" r="1.6" />
            <circle cx="17" cy="18" r="1.6" opacity="0.45" />
            <circle cx="23" cy="18" r="1.6" />
            <circle cx="11" cy="23" r="1.6" opacity="0.45" />
            <circle cx="17" cy="23" r="1.6" />
          </g>
        </svg>
      );
    case "focus":
      return (
        <svg viewBox="0 0 32 32" className="nav-icon" aria-hidden>
          <circle cx="16" cy="18" r="9.4" fill={active ? "#FFB39E" : "#FFE0D6"} stroke={INK} strokeWidth="1.9" />
          <g {...s}>
            <path d="M16 6c-2-3 0-4 2-4.4M7 18a9.4 9.4 0 0118 0" />
            <rect x="3.4" y="15" width="3.6" height="7" rx="1.8" fill={active ? "#FFC93C" : "none"} />
            <rect x="25" y="15" width="3.6" height="7" rx="1.8" fill={active ? "#FFC93C" : "none"} />
            <path d="M12.6 17q1.1-1 2.2 0M17.2 17q1.1-1 2.2 0" />
          </g>
        </svg>
      );
    case "matrix":
      return (
        <svg viewBox="0 0 32 32" className="nav-icon" aria-hidden>
          <rect x="4.5" y="4.5" width="10" height="10" rx="3" fill={active ? "#FFC93C" : "#FFF0C2"} stroke={INK} strokeWidth="1.9" />
          <rect x="17.5" y="4.5" width="10" height="10" rx="3" fill={active ? "#B9D9FF" : "#E4F1FF"} stroke={INK} strokeWidth="1.9" />
          <rect x="4.5" y="17.5" width="10" height="10" rx="3" fill={active ? "#E4D9FF" : "#F1ECFF"} stroke={INK} strokeWidth="1.9" />
          <rect x="17.5" y="17.5" width="10" height="10" rx="3" fill={active ? "#FFD3C6" : "#FFEDE7"} stroke={INK} strokeWidth="1.9" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className="nav-icon" aria-hidden>
          <circle cx="16" cy="16" r="11" fill={active ? "#E7E2FF" : "#F4F1FF"} stroke={INK} strokeWidth="1.9" />
          <circle cx="16" cy="16" r="4.2" fill={active ? "#7C6BF5" : "none"} stroke={INK} strokeWidth="1.9" />
          <g {...s}>
            <path d="M16 5v3M16 24v3M5 16h3M24 16h3M8.2 8.2l2.1 2.1M21.7 21.7l2.1 2.1M23.8 8.2l-2.1 2.1M10.3 21.7l-2.1 2.1" />
          </g>
        </svg>
      );
  }
}

/* ------------------------------------------------------------------ confetti */

export function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  const bits = Array.from({ length: 16 });
  const colors = ["#FF7A59", "#FFC93C", "#2EC4B6", "#7C6BF5", "#5DBB63", "#FF8FB1"];
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 80, overflow: "hidden" }}>
      {bits.map((_, i) => {
        const left = 50 + (Math.random() - 0.5) * 26;
        const dx = (Math.random() - 0.5) * 460;
        const delay = Math.random() * 0.18;
        const size = 6 + Math.random() * 8;
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: "46%",
              width: size,
              height: size * (Math.random() > 0.5 ? 1 : 0.55),
              borderRadius: Math.random() > 0.6 ? "50%" : 3,
              background: colors[i % colors.length],
              animation: `confetti-fly 1.15s cubic-bezier(.2,.7,.4,1) ${delay}s forwards`,
              "--dx": `${dx}px`,
            } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
}

export function Check({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke={on ? "#ffffff" : "transparent"}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
