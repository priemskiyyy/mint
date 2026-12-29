import type { LooseKind } from "src/types/internal/LooseKind";
import type { Parsed } from "src/types/Parsed";
import { createReader } from "src/utils/internal/createReader";
import { invalid } from "src/utils/internal/invalid";
import { ok } from "src/utils/internal/ok";
import { toWhole } from "src/utils/internal/toWhole";

const LARGEST = `${Number.MAX_SAFE_INTEGER}`;
const DECIMAL = /^(?:0|[1-9][0-9]*)$/;

/** So many digits, and nothing where there are none left. */
const createRest = (length: number) => {
  if (length === 0) {
    return "";
  }

  return `[0-9]{${length}}`;
};

/** Every text of a whole number up to the largest one that is exact, because a JSON Schema cannot compare a text with a number. */
const createTextPattern = () => {
  // The same as the largest up to one digit, smaller there, and free behind it.
  const smaller = Array.from(LARGEST).flatMap((digit, at) => {
    const least = at === 0 ? 1 : 0;
    const most = Number(digit) - 1;

    if (most < least) {
      return [];
    }

    return [
      `${LARGEST.slice(0, at)}[${least}-${most}]${createRest(LARGEST.length - at - 1)}`,
    ];
  });

  return toWhole(
    `(0|[1-9][0-9]{0,${LARGEST.length - 2}}|${smaller.join("|")}|${LARGEST})`,
  );
};

const createOutput = () => ({
  type: "integer",
  minimum: 0,
  maximum: Number.MAX_SAFE_INTEGER,
});

const createInput = () => ({
  anyOf: [createOutput(), { type: "string", pattern: createTextPattern() }],
});

const isCount = (value: number) =>
  // -0 is another value in a Map of some languages and the same in others.
  Number.isSafeInteger(value) && value >= 0 && !Object.is(value, -0);

/** A number that the database counts. */
export const createNumberKind = (name: string): LooseKind => {
  const parse = (value: unknown): Parsed<number> => {
    // An address holds text.
    const isText = typeof value === "string" && DECIMAL.test(value);
    const count = isText ? Number(value) : value;

    if (typeof count !== "number") {
      return invalid("not a number");
    }

    if (!isCount(count)) {
      return invalid("broken");
    }

    return ok(count);
  };

  return {
    name,
    prefix: "",
    parse,
    ...createReader(name, parse, { input: createInput, output: createOutput }),
  };
};
