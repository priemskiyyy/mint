import type { Parsed } from "@priemskiyyy/mint";
import { Effect } from "effect";
import { InvalidId } from "src/errors/InvalidId";

/** An answer of `parse` as an effect that gives the ID or fails. */
export const toEffect = (
  kind: string,
  parsed: Parsed<number | string>,
): Effect.Effect<number | string, InvalidId> => {
  if (parsed.status === "invalid") {
    return Effect.fail(new InvalidId({ kind, because: parsed.because }));
  }

  return Effect.succeed(parsed.id);
};
