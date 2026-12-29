import type { Invalid } from "src/types/Invalid";
import type { Made } from "src/types/internal/Made";
import { createReader } from "src/utils/internal/createReader";

/** Checks for one of a few kinds. */
export const createEither =
  (made: Made[]) =>
  (...names: string[]) => {
    const kinds = made.flatMap(({ kind }) => {
      if (!names.includes(kind.name)) {
        return [];
      }

      return [kind];
    });

    const parse = (value: unknown) => {
      let invalid: Invalid = { status: "invalid", because: "another kind" };

      for (const { name, parse: parseOne } of kinds) {
        const parsed = parseOne(value);

        if (parsed.status === "ok") {
          return { status: parsed.status, kind: name, id: parsed.id };
        }

        // "another kind" is true for all but one of them, so it says the least.
        if (parsed.because !== "another kind") {
          invalid = parsed;
        }
      }

      return invalid;
    };

    const options = { target: "draft-2020-12" };

    return {
      parse,
      ...createReader(names.join(" or "), parse, {
        input: () => ({
          anyOf: kinds.map((kind) =>
            kind["~standard"].jsonSchema.input(options),
          ),
        }),
        output: () => ({
          anyOf: kinds.map((kind) =>
            kind["~standard"].jsonSchema.output(options),
          ),
        }),
      }),
    };
  };
