import type { Because } from "src/types/Because";
import type { SchemaPair } from "src/types/internal/SchemaPair";
import type { JsonSchema } from "src/types/JsonSchema";
import type { Parsed } from "src/types/Parsed";
import type { StandardSchema } from "src/types/StandardSchema";

const TARGETS = ["draft-2020-12", "draft-07", "openapi-3.0"];

const describe = (what: string) =>
  ({
    "not a string": `An ID of ${what} is a text`,
    "not a number": `An ID of ${what} is a whole number`,
    "another kind": `This is an ID of something else, and not of ${what}`,
    broken: `This ID of ${what} is broken`,
  }) satisfies { [Why in Because]: string };

const createConverter =
  (create: () => JsonSchema) =>
  ({ target }: { target: string }) => {
    // The standard wants a throw here, and no guess.
    if (!TARGETS.includes(target)) {
      throw new Error(
        `Mint: there is no JSON Schema for "${target}" here, only for ${TARGETS.join(", ")}.`,
      );
    }

    return create();
  };

/** What a library reads behind `~standard`. `what` is the name in its messages. */
export const createStandard = (
  what: string,
  parse: (value: unknown) => Parsed<number | string>,
  { input, output }: SchemaPair,
): StandardSchema<number | string, number | string> => {
  const messages = describe(what);

  return {
    version: 1,
    vendor: "mint",
    validate: (value) => {
      const parsed = parse(value);

      if (parsed.status === "invalid") {
        return { issues: [{ message: messages[parsed.because] }] };
      }

      return { value: parsed.id };
    },
    jsonSchema: {
      input: createConverter(input),
      output: createConverter(output),
    },
  };
};
