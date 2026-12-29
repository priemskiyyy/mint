import type { AnyKind } from "@priemskiyyy/mint";
import { Effect, SchemaGetter, SchemaIssue } from "effect";

/** Reads an ID with the kind itself, so it also refuses a wrong one when somebody turns the checks of Effect off. */
export const createDecode = <Value>(
  { validate }: Pick<AnyKind["~standard"], "validate">,
  toValue: (id: number | string) => Value,
) =>
  SchemaGetter.transformEffect((value: number | string) => {
    const read = validate(value);

    if (read.issues !== undefined) {
      const message = read.issues.map((issue) => issue.message).join(" ");

      return Effect.fail(new SchemaIssue.InvalidValue({ message }, value));
    }

    return Effect.succeed(toValue(read.value));
  });
