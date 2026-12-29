import type { Env, TypedResponse } from "hono";
import type { BadId } from "src/types/BadId";
import type { HonoBorder } from "src/types/HonoBorder";
import type { HonoOptions } from "src/types/HonoOptions";
import type { Answer } from "src/types/internal/Answer";
import type { NotFound } from "src/types/NotFound";
import { createCheck } from "src/utils/internal/createCheck";

/**
 * `param`, `query` and `header` with your own words for a refusal. Without any, take the three as they are.
 *
 * @example
 * ```ts
 * export const { param, query, header } = hono({
 *   notFound: (context) => context.json({ error: "There is nothing here" }, 404),
 * });
 * ```
 */
export function hono<
  Lost extends Answer = TypedResponse<NotFound, 404, "json">,
  Bad extends Answer = TypedResponse<BadId, 400, "json">,
  TEnv extends Env = Env,
>(options?: HonoOptions<Lost, Bad, TEnv>): HonoBorder<Lost, Bad, TEnv>;

export function hono({
  notFound = (context) => context.json<NotFound>({ status: "notFound" }, 404),
  badRequest = (context, wrong) =>
    context.json<BadId>({ status: "badId", ...wrong }, 400),
}: HonoOptions<Answer, Answer> = {}): object {
  const createBoth = (target: "header" | "query") =>
    Object.assign(
      createCheck({ target, isOptional: false, refuse: badRequest }),
      {
        optional: createCheck({ target, isOptional: true, refuse: badRequest }),
      },
    );

  return {
    param: createCheck({
      target: "param",
      isOptional: false,
      refuse: (context) => notFound(context),
    }),
    query: createBoth("query"),
    header: createBoth("header"),
  };
}
