import type { LooseKind } from "src/types/internal/LooseKind";
import type { Shape } from "src/types/internal/Shape";
import type { Spelling } from "src/types/internal/Spelling";
import type { OwnForm } from "src/types/OwnForm";
import type { Parsed } from "src/types/Parsed";
import { LAST_TIME } from "src/utils/constants/LAST_TIME";
import { PATTERNS } from "src/utils/constants/PATTERNS";
import { createMaker } from "src/utils/internal/createMaker";
import { createReader } from "src/utils/internal/createReader";
import { decode } from "src/utils/internal/decode";
import { encode } from "src/utils/internal/encode";
import { invalid } from "src/utils/internal/invalid";
import { listSpellings } from "src/utils/internal/listSpellings";
import { ok } from "src/utils/internal/ok";
import { toTime } from "src/utils/internal/toTime";
import { toWhole } from "src/utils/internal/toWhole";

/** What stands behind the prefix, and the 32 digits that it means. */
const FORMS = {
  typeid: {
    whole: new RegExp(toWhole(PATTERNS.typeid)),
    write: encode,
    read: decode,
  },
  hex: {
    whole: new RegExp(toWhole(PATTERNS.hex)),
    write: (digits: string) => digits,
    read: (rest: string) => rest,
  },
} satisfies { [Written in OwnForm]: object };

const createPattern = (spellings: Spelling[]) => {
  const patterns = spellings.map(
    ({ form, prefix }) => `${prefix}_${PATTERNS[form]}`,
  );

  return {
    type: "string",
    pattern: toWhole(
      patterns.length === 1 ? patterns.join("") : `(${patterns.join("|")})`,
    ),
  };
};

const cut = (id: string) => {
  const at = id.lastIndexOf("_");

  return { prefix: id.slice(0, at), rest: id.slice(at + 1), isCut: at !== -1 };
};

/** A prefix with a UUID of version 7 behind it, as a TypeID or in hex. */
export const createOwnKind = (
  shape: Extract<Shape, { was: Spelling[] }>,
  next: () => string,
): LooseKind => {
  const { name, form, prefix } = shape;
  const spellings = listSpellings(shape);
  const write = (digits: string) => `${prefix}_${FORMS[form].write(digits)}`;

  const parse = (value: unknown): Parsed<string> => {
    if (typeof value !== "string") {
      return invalid("not a string");
    }

    const { prefix: beginning, rest, isCut } = cut(value);

    if (!isCut) {
      return invalid("broken");
    }

    // The prefix first: whoever swaps two IDs hears that, also when their kinds are written differently.
    const mine = spellings.filter((one) => one.prefix === beginning);

    if (mine.length === 0) {
      return invalid("another kind");
    }

    const found = mine.find((one) => FORMS[one.form].whole.test(rest));

    if (found === undefined) {
      return invalid("broken");
    }

    return ok(write(FORMS[found.form].read(rest)));
  };

  const { getDigits, ...maker } = createMaker({
    name,
    next,
    parse,
    write,
    read: (id) => FORMS[form].read(cut(id).rest),
  });

  return {
    name,
    prefix,
    parse,
    ...createReader(name, parse, {
      input: () => createPattern(spellings),
      output: () => createPattern([{ form, prefix }]),
    }),
    ...maker,
    at: (id) => new Date(Number.parseInt(getDigits(id).slice(0, 12), 16)),
    since: (moment) => {
      const time = moment.getTime();

      if (!(time >= 0 && time <= LAST_TIME)) {
        throw new RangeError(
          `Mint: ${String(moment)} is no moment that an ID can have. Give a Date from 1970 on.`,
        );
      }

      // Version 7 and the lowest variant, with zeros in every other place.
      return write(`${toTime(time)}70008${"0".repeat(15)}`);
    },
  };
};
