import { quoteTable } from "src/sql/quoteTable";
import type { Place } from "src/types/Place";

/** Every column once, where it stands first and as the last one says it. What was typed comes before the tables, and the tables know better what is a list. */
export const listOnce = (places: Place[]) => {
  const all = new Map<string, Place>();

  for (const place of places) {
    all.set(`${quoteTable(place)}.${place.column}`, place);
  }

  return Array.from(all.values());
};
