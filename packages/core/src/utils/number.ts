import type { Spec } from "src/types/Spec";

/**
 * A number that the database counts, from 0. `parse` takes the text `"42"` too, because an address holds text.
 *
 * @example
 * ```ts
 * mint({ kinds: { invoice: number() } }); // Id<"invoice", number>
 * ```
 */
export const number = (): Spec<"number", ""> => ({
  form: "number",
  prefix: "",
});
