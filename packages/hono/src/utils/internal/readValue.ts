import type { Context, Env } from "hono";
import type { Target } from "src/types/internal/Target";

/** What stands there, before anybody looked at it. */
export const readValue = {
  param: ({ req }, name) => req.param(name),
  query: ({ req }, name) => {
    const values = req.queries(name) ?? [];

    // Nobody can say which of two is meant, so both go on, and a list is no ID.
    if (values.length > 1) {
      return values;
    }

    return values[0];
  },
  header: ({ req }, name) => req.header(name),
} satisfies {
  [One in Target]: (context: Context<Env, string>, name: string) => unknown;
};
