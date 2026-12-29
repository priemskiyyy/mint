import type { Parsed } from "src/types/Parsed";
import type { StandardSchema } from "src/types/StandardSchema";

/**
 * Any kind, or what `either` gives. It is for a function that works with all of them.
 *
 * @example
 * ```ts
 * const read = <One extends AnyKind>(kind: One, value: unknown): IdOf<One> | null => …
 * ```
 */
export type AnyKind = {
  parse: (value: unknown) => Parsed<number | string>;
  is: (value: unknown) => boolean;
  "~standard": StandardSchema<number | string, number | string>;
};
