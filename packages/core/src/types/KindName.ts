import type { AnyIds } from "src/types/AnyIds";

/**
 * The names of all kinds. A `Record` over it stops compiling when a kind is added.
 *
 * @example
 * ```ts
 * const labels: Record<KindName<typeof ids>, string> = {
 *   user: "Person",
 *   folder: "Folder",
 * };
 * ```
 */
export type KindName<All extends AnyIds> = Exclude<
  keyof All & string,
  keyof AnyIds
>;
