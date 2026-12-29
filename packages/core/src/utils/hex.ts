import type { Spec } from "src/types/Spec";

/**
 * The prefix and the 32 signs of a UUID without its dashes. It is for a table that has such IDs already.
 *
 * @example
 * ```ts
 * mint({ kinds: { user: hex("usr") } }); // "usr_01890a5d96ee7f3c9a1b2c3d4e5f6071"
 * ```
 */
export const hex = <const Prefix extends string>(
  prefix: Prefix,
): Spec<"hex", Prefix> => ({ form: "hex", prefix });
