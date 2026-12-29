import type { OwnForm } from "src/types/OwnForm";
import type { Spec } from "src/types/Spec";

/**
 * A kind that was written differently before. It still reads the old IDs, and gives them back in the new spelling.
 *
 * @example
 * ```ts
 * const member: Renamed = { prefix: "mbr", was: ["usr", hex("usr")] };
 * ```
 */
export type Renamed = {
  /** `"typeid"` when it is left out. */
  form?: OwnForm;
  prefix: string;
  /** Every spelling that an old link, row or app may still have. Taking one out is a decision, and not cleaning up. */
  was: readonly (Spec<"hex"> | string)[];
};
