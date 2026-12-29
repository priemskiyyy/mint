import type { Held } from "src/types/internal/Held";
import { HELD } from "src/utils/constants/HELD";
import { isObject } from "src/utils/internal/isObject";

/** Lets a column remember its kind, for `listColumns`. Drizzle hands this one object from the builder to the column. */
export const hold = <Builder extends object>(builder: Builder, held: Held) => {
  const config: unknown = Reflect.get(builder, "config");

  if (isObject(config)) {
    Reflect.set(config, HELD, held);
  }

  return builder;
};
