import type { AnyKind } from "src/types/AnyKind";

/**
 * The ID that a kind or an `either` gives.
 *
 * @example
 * ```ts
 * type Folder = IdOf<typeof ids.folder>; // Id<"folder">
 * ```
 */
export type IdOf<One extends Pick<AnyKind, "is">> = One extends {
  is: (value: unknown) => value is infer Value;
}
  ? Value
  : never;
