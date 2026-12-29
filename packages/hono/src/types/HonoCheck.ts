import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { Env } from "hono";
import type { Answer } from "src/types/internal/Answer";
import type { Checked } from "src/types/Checked";
import type { Kinds } from "src/types/internal/Kinds";
import type { Target } from "src/types/internal/Target";

/** Checks one ID or several, and gives them with their kind to `context.req.valid`. */
export type HonoCheck<
  Place extends Target,
  Refusal extends Answer,
  TEnv extends Env = Env,
> = {
  <const Name extends string, One extends AnyKind>(
    name: Name,
    kind: One,
  ): Checked<
    Place,
    { [Only in Name]: string },
    { [Only in Name]: IdOf<One> },
    Refusal,
    TEnv
  >;
  <All extends Kinds>(
    kinds: All,
  ): Checked<
    Place,
    { [Name in keyof All]: string },
    { [Name in keyof All]: IdOf<All[Name]> },
    Refusal,
    TEnv
  >;
};
