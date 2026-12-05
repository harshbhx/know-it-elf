import type { CSSProperties } from "react";
import type { IconWeight } from "@phosphor-icons/react";
import { ICONS, type IconName } from "../lib/icons.ts";

/**
 * A UI icon by meaning: <Icon name="copy" />. Decorative by default (hidden
 * from screen readers, because buttons carry their own text); pass `label`
 * when the icon is the only thing that says what something is.
 */
export function Icon({
  name,
  size = 20,
  weight = "bold",
  color,
  label,
  style,
}: {
  name: IconName;
  size?: number;
  weight?: IconWeight;
  color?: string;
  label?: string;
  style?: CSSProperties;
}) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      weight={weight}
      color={color}
      style={style}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}
