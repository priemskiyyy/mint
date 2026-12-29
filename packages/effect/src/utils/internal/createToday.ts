import type { AnyKind } from "@priemskiyyy/mint";
import { Schema } from "effect";

/** The check of an ID that is written: it has to be spelled as it is made today. */
export const createToday = ({ is, "~standard": { validate } }: AnyKind) =>
  Schema.makeFilter((value: number | string) => {
    if (is(value)) {
      return undefined;
    }

    return (
      validate(value).issues?.[0]?.message ??
      "This ID has an old spelling. `parse` gives the new one."
    );
  });
