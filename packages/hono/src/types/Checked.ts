import type { Env, MiddlewareHandler } from "hono";
import type { Answer } from "src/types/internal/Answer";
import type { Target } from "src/types/internal/Target";

/** A middleware of Hono that knows what it wants from a request, what it gives to a route, and how it refuses. */
export type Checked<
  Place extends Target,
  Wanted,
  Given,
  Refusal extends Answer,
  TEnv extends Env,
> = MiddlewareHandler<
  TEnv,
  string,
  { in: { [One in Place]: Wanted }; out: { [One in Place]: Given } },
  Refusal
>;
