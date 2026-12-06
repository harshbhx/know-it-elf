// Original artwork for Know-It-Elf, drawn as inline SVG in the Wish Book style
// (see DESIGN.md): a printed page in fir ink, and marks people make on it.
import type { Seat } from "../../shared/types.ts";
import { FoilSeal, loopPath, Sticker, type StickerColor } from "../components/Marks.tsx";

/** The emblem: a gift on a scrap of catalog page, circled in red marker. */
export function Logo({ size = 40, title }: { size?: number; title?: string }) {
  return (
    <svg
      className="logo"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect className="logo-page" x="5" y="5" width="54" height="54" rx="3" />
      <g className="logo-ink">
        <rect x="20" y="31" width="24" height="17" rx="1.5" />
        <rect x="18" y="25" width="28" height="7" rx="1.5" />
        <path d="M32 25 C27 16 19 18 22.5 23.5 C24.5 26 29 25.5 32 25 Z M32 25 C37 16 45 18 41.5 23.5 C39.5 26 35 25.5 32 25 Z" />
      </g>
      <rect className="logo-ribbon" x="30.4" y="25" width="3.2" height="23" />
      <path className="logo-loop" d={loopPath("logo", { cx: 32, cy: 35, rx: 24.5, ry: 20.5 })} />
    </svg>
  );
}

/** "Know-It-Elf", with the Elf circled the way the giftee circles a gift. */
export function Wordmark() {
  return (
    <span className="wordmark">
      Know-It-
      <span className="wordmark-circled">
        Elf
        <svg className="wordmark-loop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={loopPath("wordmark", { cx: 50, cy: 52, rx: 50, ry: 44, n: 2.3 })} />
        </svg>
      </span>
    </span>
  );
}

export type ElfKind = "tinsel" | "sprig" | "holly" | "nani";

const ELF_NAMES: Record<ElfKind, string> = { tinsel: "Tinsel", sprig: "Sprig", holly: "Holly", nani: "Nani" };

/**
 * An elf's mark. Tinsel, the AI, is the gold foil seal; the helper elves
 * (and Nani in solo) get stickers with a sign instead of an initial.
 */
export function ElfAvatar({ kind, size = 44, title }: { kind: ElfKind; size?: number; title?: string }) {
  const name = title ?? ELF_NAMES[kind];
  if (kind === "tinsel") return <FoilSeal size={size} title={name} />;
  return <Sticker seat={{ id: `elf-${kind}`, kind, name }} size={size * 0.86} label={name} tilt={false} />;
}

/** A player's mark: their sticker, or an elf's. */
export function Avatar({ seat, size = 40, colors }: { seat: Seat; size?: number; colors?: Map<string, StickerColor> }) {
  if (seat.kind !== "human") return <ElfAvatar kind={seat.kind} size={size} title={seat.name} />;
  return <Sticker seat={seat} colors={colors} size={size} label={seat.name} />;
}
