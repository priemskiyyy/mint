import type { Held } from "src/types/internal/Held";
import { HELD } from "src/utils/constants/HELD";
import { isObject } from "src/utils/internal/isObject";

const read = (value: unknown, name: string | symbol): unknown => {
  if (!isObject(value)) {
    return undefined;
  }

  return Reflect.get(value, name);
};

const isHeld = (value: unknown): value is Held =>
  isObject(value) && "kind" in value && "as" in value;

/** The kind of a column that `column` or `key` made, and how many lists are around it. Any other column has none. */
export const readHeld = (
  column: unknown,
  depth = 0,
): (Held & { depth: number }) | undefined => {
  const inside = read(column, "baseColumn");

  // In Drizzle 0.45 a list is a column of its own around the one that Mint made.
  if (inside !== undefined) {
    return readHeld(inside, depth + 1);
  }

  const held = read(read(column, "config"), HELD);

  if (!isHeld(held)) {
    return undefined;
  }

  // And in 1.0 it is the same column, which says how deep it is.
  const dimensions = read(column, "dimensions");

  if (typeof dimensions === "number") {
    return { ...held, depth: dimensions };
  }

  return { ...held, depth };
};
