import type { CSSProperties } from "react";
import { ICONS, type IconName } from "../lib/icons.ts";

/** Lucide draws with strokes: "fine" for big decorative icons, "bold" next to button text. */
const STROKE = { fine: 1.5, regular: 2, bold: 2.5 } as const;

/**
 * A UI icon by meaning: <Icon name="copy" />. Decorative by default (hidden
 * from screen readers, because buttons carry their own text); pass `label`
 * when the icon is the only thing that says what something is.
 */
export function Icon({
  name,
  size = 20,
  stroke = "regular",
  filled = false,
  color,
  label,
  style,
}: {
  name: IconName;
  size?: number;
  stroke?: keyof typeof STROKE;
  /** Fill the shape too (play, pause): reads as a solid button glyph. */
  filled?: boolean;
  color?: string;
  label?: string;
  style?: CSSProperties;
}) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      strokeWidth={STROKE[stroke]}
      absoluteStrokeWidth={size > 32}
      fill={filled ? "currentColor" : "none"}
      color={color}
      style={style}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
}
