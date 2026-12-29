import type { AnyKind } from "src/types/AnyKind";

/**
 * What a schema of this kind takes: a text, or also a number where a database counts.
 *
 * @example
 * ```ts
 * type Invoice = InputOf<typeof ids.invoice>; // number | string
 * ```
 */
export type InputOf<One extends AnyKind> = One extends {
  "~standard": { types?: { input: infer Input } };
}
  ? Input
  : never;
