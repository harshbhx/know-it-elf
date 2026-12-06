import type { CSSProperties } from "react";
import type { Seat } from "../../shared/types.ts";
import { Icon } from "../components/Icon.tsx";
import { PlayerDot, TinselSeal, type AvatarColor } from "../components/Marks.tsx";

/**
 * The logo: a gift box wearing an elf hat, white on a Ribbon-red tile. The
 * shapes use classes so the favicon script can bake the colours in.
 */
export function Logo({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <svg
      className="logo"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect className="logo-tile" width="32" height="32" rx="8" />
      <path className="logo-gift" d="M12.4 12.2c.9-3.7 3.6-6.4 8.6-7.3-1.6 2.1-2 4.6-1.5 7.3z" />
      <circle className="logo-gift" cx="22.6" cy="4.9" r="1.85" />
      <rect className="logo-gift" x="6" y="12.2" width="20" height="4.3" rx="1.4" />
      <rect className="logo-gift" x="7.4" y="17.3" width="17.2" height="9.2" rx="1.6" />
      <rect className="logo-tile" x="15" y="12.2" width="2" height="14.3" />
    </svg>
  );
}

export function Wordmark({ size = 32 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ "--logo": `${size}px` } as CSSProperties}>
      <Logo size={size} />
      <span className="wordmark-text">Know-It-Elf</span>
    </span>
  );
}

export type ElfKind = "tinsel" | "sprig" | "holly" | "nani";

const ELF_NAMES: Record<ElfKind, string> = { tinsel: "Tinsel", sprig: "Sprig", holly: "Holly", nani: "Nani" };

/**
 * An elf's avatar. Tinsel, the AI, wears the elf hat in Tinsel green; the
 * helper elves and Nani get a round avatar with a sign instead of an initial.
 */
export function ElfAvatar({ kind, size = 40, title }: { kind: ElfKind; size?: number; title?: string }) {
  const name = title ?? ELF_NAMES[kind];
  if (kind === "tinsel") return <TinselSeal size={size} title={name} />;
  return (
    <span className={`elf-avatar elf-${kind}`} style={{ "--size": `${size}px` } as CSSProperties} role="img" aria-label={name} title={name}>
      <Icon name={kind} size={Math.round(size * 0.52)} />
    </span>
  );
}

/** A player's avatar: their initial on their colour, or an elf's. */
export function Avatar({ seat, size = 40, colors }: { seat: Seat; size?: number; colors?: Map<string, AvatarColor> }) {
  if (seat.kind !== "human") return <ElfAvatar kind={seat.kind} size={size} title={seat.name} />;
  return <PlayerDot seat={seat} colors={colors} size={size} label={seat.name} />;
}
