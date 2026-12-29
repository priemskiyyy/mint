import type { AnyIds } from "src/types/AnyIds";
import type { Inspected } from "src/types/Inspected";
import { readMint } from "src/utils/internal/readMint";
import { readShape } from "src/utils/internal/readShape";

/**
 * What every kind was declared with, in the order of the declaration. For a lock file, a migration or a document, and for whoever builds on Mint.
 *
 * @example
 * ```ts
 * inspect(ids);
 * // [{ name: "user", form: "typeid", prefix: "usr", was: [] }]
 * ```
 */
export const inspect = (ids: AnyIds): Inspected[] =>
  Object.entries(readMint(ids).options.kinds).map(([name, declared]) => ({
    was: [],
    ...readShape(name, declared),
  }));
