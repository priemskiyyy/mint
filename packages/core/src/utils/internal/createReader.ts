import type { LooseKind } from "src/types/internal/LooseKind";
import type { SchemaPair } from "src/types/internal/SchemaPair";
import type { Parsed } from "src/types/Parsed";
import { createStandard } from "src/utils/internal/createStandard";

/** What follows from `parse`, and is the same for every kind. */
export const createReader = (
  what: string,
  parse: (value: unknown) => Parsed<number | string>,
  schemas: SchemaPair,
): Pick<LooseKind, "is" | "keys" | "~standard"> => ({
  is: (value) => {
    const parsed = parse(value);

    // `parse` may turn an old spelling or a text into the ID. That one is no ID yet.
    return parsed.status === "ok" && parsed.id === value;
  },
  keys: (object) =>
    Object.keys(object).flatMap((key) => {
      const parsed = parse(key);

      // Another spelling is not a key of this object.
      if (parsed.status === "invalid" || `${parsed.id}` !== key) {
        return [];
      }

      return [parsed.id];
    }),
  "~standard": createStandard(what, parse, schemas),
});
