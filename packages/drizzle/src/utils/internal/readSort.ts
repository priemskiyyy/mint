import { listPatterns } from "@priemskiyyy/mint/tools";
import type { LooseKind } from "src/types/internal/LooseKind";

/** Which type of a database this kind wants. */
export const readSort = (kind: LooseKind) => {
  // Only a number is no text.
  if (listPatterns(kind, "output").length === 0) {
    return "count";
  }

  // Apart from a number, only a bare UUID has no prefix.
  if (kind.prefix === "") {
    return "uuid";
  }

  return "text";
};
