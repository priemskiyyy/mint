/**
 * Why a value is no ID of this kind.
 *
 * - `"not a string"`: nothing that is written like an ID at all.
 * - `"not a number"`: the same, for a kind that the database counts.
 * - `"another kind"`: it begins like something else. Often two of them are swapped.
 * - `"broken"`: the beginning is right, and the rest is not.
 */
export type Because =
  "not a string" | "not a number" | "another kind" | "broken";
