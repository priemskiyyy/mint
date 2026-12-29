import type { AnyKind } from "src/types/AnyKind";
import type { JsonSchema } from "src/types/JsonSchema";

const isList = (value: unknown): value is JsonSchema[] => Array.isArray(value);

const readPatterns = ({ anyOf, pattern }: JsonSchema): string[] => {
  if (isList(anyOf)) {
    return anyOf.flatMap(readPatterns);
  }

  if (pattern === undefined) {
    return [];
  }

  return [`${pattern}`];
};

/**
 * What the text of an ID looks like, for a schema of somebody else: one regular expression for each kind. `"input"` has every old spelling, and `"output"` only the one of today.
 *
 * A number is no text, so it has none in `"output"`.
 *
 * @example
 * ```ts
 * new RegExp(listPatterns(ids.either("user", "team"), "input").join("|"));
 * ```
 */
export const listPatterns = (
  { "~standard": { jsonSchema } }: AnyKind,
  side: "input" | "output",
) => readPatterns(jsonSchema[side]({ target: "draft-2020-12" }));
