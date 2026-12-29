import type { Type } from "typescript";

/** The symbol that Mint puts on its IDs, as the compiler writes it. */
const BRAND = "__@kind@";

/** Whether a type is an ID of Mint itself. */
export const isId = (type: Type) =>
  type
    .getProperties()
    .some(({ escapedName }) => `${escapedName}`.startsWith(BRAND));
