import type { Env } from "hono";
import type { HonoCheck } from "src/types/HonoCheck";
import type { HonoOptionalCheck } from "src/types/HonoOptionalCheck";
import type { Answer } from "src/types/internal/Answer";

/** The three places of a request where an ID stands, apart from its body. */
export type HonoBorder<
  Lost extends Answer,
  Bad extends Answer,
  TEnv extends Env = Env,
> = {
  param: HonoCheck<"param", Lost, TEnv>;
  query: HonoCheck<"query", Bad, TEnv> & {
    optional: HonoOptionalCheck<"query", Bad, TEnv>;
  };
  header: HonoCheck<"header", Bad, TEnv> & {
    optional: HonoOptionalCheck<"header", Bad, TEnv>;
  };
};
