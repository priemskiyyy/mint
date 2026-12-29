import type { LooseKind } from "src/types/internal/LooseKind";
import type { Parsed } from "src/types/Parsed";
import { PATTERNS } from "src/utils/constants/PATTERNS";
import { createMaker } from "src/utils/internal/createMaker";
import { createReader } from "src/utils/internal/createReader";
import { invalid } from "src/utils/internal/invalid";
import { ok } from "src/utils/internal/ok";
import { toDigits } from "src/utils/internal/toDigits";
import { toUuid } from "src/utils/internal/toUuid";
import { toWhole } from "src/utils/internal/toWhole";

const pattern = toWhole(PATTERNS.uuid);
const whole = new RegExp(pattern);

/** A bare UUID. It has no `at`, because one of version 4 has no time in it. */
export const createUuidKind = (name: string, next: () => string): LooseKind => {
  const parse = (value: unknown): Parsed<string> => {
    if (typeof value !== "string") {
      return invalid("not a string");
    }

    if (!whole.test(value)) {
      return invalid("broken");
    }

    return ok(value);
  };

  const { create, uuid, from } = createMaker({
    name,
    next,
    parse,
    write: toUuid,
    read: toDigits,
  });

  const schema = () => ({ type: "string", pattern });

  return {
    name,
    prefix: "",
    parse,
    ...createReader(name, parse, { input: schema, output: schema }),
    create,
    uuid,
    from,
  };
};
