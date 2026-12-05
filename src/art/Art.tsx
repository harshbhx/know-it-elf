// Original artwork for Know-It-Elf, drawn as inline SVG.
import type { CSSProperties } from "react";

type SvgProps = { size?: number; className?: string; style?: CSSProperties; title?: string };

function Svg({ size = 48, className, style, title, viewBox = "0 0 64 64", children }: SvgProps & { viewBox?: string; children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={className}
      style={style}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      {children}
    </svg>
  );
}

/** The emblem: a gift box wearing an elf hat. */
export function Logo({ size = 40, ...rest }: SvgProps) {
  return (
    <Svg size={size} {...rest}>
      <rect x="11" y="30" width="42" height="27" rx="6" fill="#c22f48" />
      <rect x="11" y="30" width="42" height="8" rx="4" fill="#e2445c" />
      <rect x="29" y="30" width="6" height="27" fill="#f2c14e" />
      <circle cx="23.5" cy="44" r="2.4" fill="#2a1830" />
      <circle cx="40.5" cy="44" r="2.4" fill="#2a1830" />
      <path d="M27 49.5q5 3.6 10 0" stroke="#2a1830" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M14 29C19 17 33 9 54 6c-6 6-8 13-5 23z" fill="#2f7a5f" />
      <path d="M21 21c7-5 17-9 28-11" stroke="#7fd1b9" strokeOpacity=".5" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="10" y="26" width="44" height="7" rx="3.5" fill="#fdf8ee" />
      <circle cx="54" cy="6.5" r="4" fill="#f2c14e" />
      <circle cx="52.8" cy="5.2" r="1.2" fill="#fff6d6" />
    </Svg>
  );
}

export function Wordmark() {
  return (
    <span className="brand-word">
      Know-It-<b>Elf</b>
    </span>
  );
}

const SKIN = "#f3c9a0";

/** Tinsel (the AI), Sprig (practical), Holly (chaos) and Nani (solo persona). */
export function ElfAvatar({ kind, size = 44, ...rest }: SvgProps & { kind: "tinsel" | "sprig" | "holly" | "nani" }) {
  if (kind === "nani") {
    return (
      <Svg size={size} title={rest.title ?? "Nani"} {...rest}>
        <circle cx="32" cy="34" r="27" fill="#4c2359" />
        <circle cx="32" cy="14" r="8" fill="#d9d3db" />
        <path d="M13 34c0-13 8-21 19-21s19 8 19 21c-5-6-12-8-19-8s-14 2-19 8z" fill="#d9d3db" />
        <circle cx="32" cy="36" r="15" fill={SKIN} />
        <circle cx="26" cy="35" r="4.6" fill="none" stroke="#2a1830" strokeWidth="1.8" />
        <circle cx="38" cy="35" r="4.6" fill="none" stroke="#2a1830" strokeWidth="1.8" />
        <path d="M30.6 35h2.8" stroke="#2a1830" strokeWidth="1.6" />
        <circle cx="26" cy="35" r="1.4" fill="#2a1830" />
        <circle cx="38" cy="35" r="1.4" fill="#2a1830" />
        <path d="M27.5 43.5q4.5 3 9 0" stroke="#2a1830" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M14 58c4-8 10-11 18-11s14 3 18 11" fill="#c22f48" />
        <path d="M20 54l4-5M44 54l-4-5" stroke="#f2c14e" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="27" r="1.4" fill="#e2445c" />
      </Svg>
    );
  }
  const hat = kind === "tinsel" ? "#1f5c49" : kind === "sprig" ? "#5fae7f" : "#c22f48";
  const band = kind === "holly" ? "#fdf8ee" : "#f2c14e";
  return (
    <Svg size={size} title={rest.title ?? kind[0]!.toUpperCase() + kind.slice(1)} {...rest}>
      <circle cx="32" cy="34" r="27" fill={kind === "tinsel" ? "#2b1435" : kind === "sprig" ? "#12382d" : "#4a1622"} />
      <path d="M12 36l-6-9 12 3zM52 36l6-9-12 3z" fill={SKIN} />
      <circle cx="32" cy="38" r="15" fill={SKIN} />
      <circle cx="26.5" cy="37.5" r="2" fill="#2a1830" />
      <circle cx="37.5" cy="37.5" r="2" fill="#2a1830" />
      <circle cx="23" cy="42.5" r="2.6" fill="#f39ab6" opacity=".75" />
      <circle cx="41" cy="42.5" r="2.6" fill="#f39ab6" opacity=".75" />
      <path d={kind === "holly" ? "M26.5 44q5.5 5 11 0" : "M27.5 44.5q4.5 3.4 9 0"} stroke="#2a1830" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d={kind === "holly" ? "M15 28C20 13 35 6 55 9c-8 4-11 11-8 19z" : "M16 28C21 15 33 7 50 4c-5 7-6 15-3 24z"} fill={hat} />
      <rect x="14" y="25" width="36" height="7" rx="3.5" fill={band} />
      {kind === "tinsel" && (
        <>
          <circle cx="50" cy="5" r="3.6" fill="#f2c14e" />
          <path d="M28 15l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.3 1.3.4-2.6-1.9-1.8 2.7-.4z" fill="#f8d983" />
          <path d="M38 11l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.5.8.3-1.7-1.3-1.2 1.8-.2z" fill="#f8d983" />
        </>
      )}
      {kind === "sprig" && (
        <>
          <path d="M44 14c4-4 9-3 10 1-4 1-7 1-10-1zM44 14c-1-5 2-9 6-9 0 4-2 7-6 9z" fill="#2f7a5f" />
          <circle cx="44" cy="15" r="2" fill="#e2445c" />
          <circle cx="47" cy="16.5" r="1.8" fill="#e2445c" />
        </>
      )}
      {kind === "holly" && (
        <>
          <circle cx="55" cy="9" r="3.6" fill="#fdf8ee" />
          <circle cx="28" cy="18" r="1.6" fill="#fdf8ee" />
          <circle cx="38" cy="14" r="1.4" fill="#fdf8ee" />
          <circle cx="45" cy="19" r="1.5" fill="#fdf8ee" />
        </>
      )}
    </Svg>
  );
}

const PAPERS = [
  { paper: "#c22f48", band: "#f2c14e", dots: "#ef5f74" },
  { paper: "#1f5c49", band: "#fdf8ee", dots: "#3f9a7a" },
  { paper: "#4c2359", band: "#f2c14e", dots: "#7a3f8c" },
  { paper: "#c8962a", band: "#c22f48", dots: "#f2c14e" },
  { paper: "#4f8fc7", band: "#fdf8ee", dots: "#8ec5f2" },
];

/** A wrapped present, for the landing stage and the reveal. */
export function GiftBox({ variant = 0, size = 110, open = false, ...rest }: SvgProps & { variant?: number; open?: boolean }) {
  const p = PAPERS[variant % PAPERS.length]!;
  const id = `dots-${variant}`;
  return (
    <Svg size={size} viewBox="0 0 100 100" {...rest}>
      <defs>
        <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" fill={p.dots} />
          <circle cx="9" cy="9" r="1.2" fill={p.dots} />
        </pattern>
      </defs>
      <ellipse cx="50" cy="95" rx="38" ry="4" fill="rgba(0,0,0,.35)" />
      <rect x="14" y="42" width="72" height="52" rx="6" fill={p.paper} />
      <rect x="14" y="42" width="72" height="52" rx="6" fill={`url(#${id})`} />
      <rect x="45" y="42" width="10" height="52" fill={p.band} />
      <g style={{ transform: open ? "translate(6px,-22px) rotate(-18deg)" : undefined, transformOrigin: "20px 40px", transition: "transform .5s cubic-bezier(.2,.9,.3,1.3)" }}>
        <rect x="9" y="30" width="82" height="15" rx="5" fill={p.paper} />
        <rect x="9" y="30" width="82" height="15" rx="5" fill={`url(#${id})`} />
        <rect x="45" y="30" width="10" height="15" fill={p.band} />
        <path d="M50 31c-6-14-24-14-20-3 3 6 13 5 20 3z" fill={p.band} />
        <path d="M50 31c6-14 24-14 20-3-3 6-13 5-20 3z" fill={p.band} />
        <circle cx="50" cy="31" r="4.5" fill={p.band} stroke="rgba(0,0,0,.15)" />
      </g>
    </Svg>
  );
}

/** Wax seal used for sealed picks and Tinsel's commitment. */
export function SealIcon({ size = 30, verified = false, ...rest }: SvgProps & { verified?: boolean }) {
  const bumps = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return `${32 + Math.cos(a) * 27},${32 + Math.sin(a) * 27}`;
  });
  return (
    <Svg size={size} {...rest}>
      <polygon points={bumps.join(" ")} fill={verified ? "#2f7a5f" : "#c22f48"} />
      <circle cx="32" cy="32" r="25" fill={verified ? "#2f7a5f" : "#c22f48"} />
      <circle cx="32" cy="32" r="18" fill="none" stroke={verified ? "#7fd1b9" : "#ef5f74"} strokeWidth="2.5" />
      {verified ? (
        <path d="M23 33l6 6 12-13" stroke="#fdf8ee" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <>
          <path d="M22 38c3-9 10-14 20-16-3 4-3 9-1 16z" fill="#f2c14e" />
          <rect x="21" y="36" width="22" height="4.5" rx="2.2" fill="#f8d983" />
        </>
      )}
    </Svg>
  );
}

export function Envelope({ size = 64, sealed = false, ...rest }: SvgProps & { sealed?: boolean }) {
  return (
    <Svg size={size} viewBox="0 0 80 60" {...rest}>
      <rect x="4" y="8" width="72" height="46" rx="6" fill={sealed ? "#fdf8ee" : "rgba(253,248,238,.18)"} stroke={sealed ? "none" : "rgba(253,248,238,.45)"} strokeDasharray={sealed ? undefined : "4 4"} strokeWidth="2" />
      <path d="M6 12l34 24 34-24" fill="none" stroke={sealed ? "#d9c193" : "rgba(253,248,238,.45)"} strokeWidth="2.5" strokeLinejoin="round" />
      {sealed && (
        <>
          <circle cx="40" cy="36" r="9" fill="#c22f48" />
          <circle cx="40" cy="36" r="6" fill="none" stroke="#ef5f74" strokeWidth="1.5" />
          <path d="M35.5 38.5c1.5-4 4.5-6.5 9-7-1.2 2-1.2 4.2-.4 7z" fill="#f2c14e" />
        </>
      )}
    </Svg>
  );
}

export function Coal({ size = 34, ...rest }: SvgProps) {
  return (
    <Svg size={size} {...rest}>
      <path d="M12 40c-4-10 3-21 14-23 6-8 19-6 23 3 9 2 12 12 8 20-2 9-14 13-24 11-10 3-19-2-21-11z" fill="#1d1a22" />
      <path d="M22 28c3-3 7-4 11-3M41 26c3 1 5 3 6 6" stroke="#55505e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="30" cy="40" r="2" fill="#3a3541" />
      <circle cx="44" cy="44" r="1.6" fill="#3a3541" />
    </Svg>
  );
}

const HUMAN_COLORS = ["#f2c14e", "#7fd1b9", "#f39ab6", "#8ec5f2", "#b79cf2", "#f6a26b", "#c6e07a", "#ffd1dc"];

export function colorFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return HUMAN_COLORS[h % HUMAN_COLORS.length]!;
}

/** A player's avatar: their initial on a colour of their own, or an elf. */
export function Avatar({ seat, size = 40 }: { seat: { id: string; name: string; kind: string }; size?: number }) {
  if (seat.kind === "tinsel" || seat.kind === "sprig" || seat.kind === "holly" || seat.kind === "nani") {
    return <ElfAvatar kind={seat.kind} size={size} title={seat.name} />;
  }
  return (
    <span className="avatar" style={{ width: size, height: size, background: colorFor(seat.id), fontSize: size * 0.45 }} aria-hidden="true">
      {seat.name.trim()[0]?.toUpperCase() ?? "?"}
    </span>
  );
}
