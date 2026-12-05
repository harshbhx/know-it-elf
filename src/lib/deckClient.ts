import { getItem } from "../../shared/deck.ts";
import type { Slot } from "../../shared/types.ts";

/** The kind of a deck item, for colouring icons on the Wish Card. */
export function getItemSlot(id: string): Slot {
  return getItem(id)?.slot ?? "safe";
}
