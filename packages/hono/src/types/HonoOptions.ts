import type { Context, Env } from "hono";
import type { Answer } from "src/types/internal/Answer";
import type { BadId } from "src/types/BadId";

/** Your own words for a refusal. A client of `hc` knows their type. Write `(context: Context<AppEnv>)` to read what an earlier middleware has set. */
export type HonoOptions<
  Lost extends Answer,
  Bad extends Answer,
  TEnv extends Env = Env,
> = {
  /** A wrong ID in the address. Give the answer that a thing gets which does not exist. */
  notFound?: (context: Context<TEnv, string>) => Lost | Promise<Lost>;
  /** A wrong ID in a query or a header. */
  badRequest?: (
    context: Context<TEnv, string>,
    wrong: Omit<BadId, "status">,
  ) => Bad | Promise<Bad>;
};
