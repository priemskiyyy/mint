import type { LooseKind } from "src/types/internal/LooseKind";
import type { Parsed } from "src/types/Parsed";
import { PATTERNS } from "src/utils/constants/PATTERNS";
import { createReader } from "src/utils/internal/createReader";
import { invalid } from "src/utils/internal/invalid";
import { ok } from "src/utils/internal/ok";
import { toWhole } from "src/utils/internal/toWhole";

const rest = new RegExp(toWhole(PATTERNS.foreign));

/** What stands for something else in a pattern. A "-" does not, and with a "\" before it, a validator with the flag "u" refuses the whole pattern. */
const escape = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");

/** An ID that somebody else makes. Only its prefix is known, and that it has no blanks. */
export const createForeignKind = (name: string, prefix: string): LooseKind => {
  const parse = (value: unknown): Parsed<string> => {
    if (typeof value !== "string") {
      return invalid("not a string");
    }

    if (!value.startsWith(prefix)) {
      return invalid("another kind");
    }

    if (!rest.test(value.slice(prefix.length))) {
      return invalid("broken");
    }

    return ok(value);
  };

  const schema = () => ({
    type: "string",
    pattern: toWhole(`${escape(prefix)}${PATTERNS.foreign}`),
  });

  return {
    name,
    prefix,
    parse,
    ...createReader(name, parse, { input: schema, output: schema }),
  };
};
