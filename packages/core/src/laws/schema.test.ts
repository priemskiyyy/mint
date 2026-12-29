import { Ajv2020 } from "ajv/dist/2020.js";
import fc from "fast-check";
import type { AnyKind } from "src/index";
import { ids, makers } from "src/laws/ids.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { createMutations } from "src/testing/internal/createMutations";
import { createRandom } from "src/testing/internal/createRandom";
import { createWrong } from "src/testing/internal/createWrong";
import { readMint } from "src/utils/internal/readMint";
import { describe, expect, test } from "vitest";

const target = "draft-2020-12";

/** Asks a validator that knows nothing of Mint. */
const createAsk = ({ "~standard": { jsonSchema } }: AnyKind) => {
  // It gives every pattern the flag "u", which refuses more than a plain one.
  const ajv = new Ajv2020({ strict: true, allowUnionTypes: false });
  const input = ajv.compile(jsonSchema.input({ target }));
  const output = ajv.compile(jsonSchema.output({ target }));

  return (value: unknown) => ({
    parse: input(value) === true,
    is: output(value) === true,
  });
};

const either = ids.either("user", "moved", "customer");

const kinds: (AnyKind & { name: string })[] = [
  ...readMint(ids).kinds,
  { name: "either", ...either },
];

const good = makers.map((kind) => kind.create());

const old = [
  "mvd_01h2xcejqtf2nbrexx3vqjhp41",
  "mov_0188bac74afa78aabc3bbd1eef28d881",
  "mover_0188bac74afa78aabc3bbd1eef28d881",
  "bak_01h2xcejqtf2nbrexx3vqjhp41",
];

const known = [
  ...good,
  ...old,
  ...["cus_Nf12", "cus_", "cus_a b", `cus_${"x".repeat(255)}`],
  ...[`cus_${"x".repeat(256)}`, "price-(1).x", "price-(1)x", "price-(1)."],
  ...["0", "42", "042", "-1", "1e3", "1.0", "9007199254740991"],
  ...["9007199254740992", "9007199254741000", "9010000000000000"],
  ...["10000000000000000", "8999999999999999", "9006999999999999"],
];

describe.each(kinds)("law 6: the JSON Schema of $name", (kind) => {
  // In a test and not here, so that a pattern that nobody can read fails a test.
  const createCompare = () => {
    const ask = createAsk(kind);

    return (value: unknown) => {
      expect(ask(value), JSON.stringify(value)).toEqual({
        parse: kind.parse(value).status === "ok",
        is: kind.is(value),
      });
    };
  };

  test("says the same as the code about everything that is known to arrive", () => {
    const compare = createCompare();

    known.forEach(compare);

    const wrong = [...good, ...old].flatMap((id) =>
      createWrong({ prefix: "usr" }, id, good),
    );

    for (const [, value] of wrong) {
      // JSON has no `undefined` and no classes.
      if (value !== undefined && !(value instanceof String)) {
        compare(value);
      }
    }
  });

  test("says the same as the code about IDs with random mistakes", () => {
    const compare = createCompare();
    const mutations = createMutations(createRandom(1), good);

    fc.assert(
      fc.property(
        fc.constantFrom(...known),
        fc.constantFrom(...mutations),
        (id, { change }) => {
          compare(change(id));
        },
      ),
      { numRuns: RUNS * 5 },
    );
  });

  test("says the same as the code about anything else that JSON can hold", () => {
    const compare = createCompare();

    fc.assert(
      fc.property(
        fc.oneof(
          // -0 is the one value that no JSON Schema can refuse.
          fc.jsonValue().filter((value) => !Object.is(value, -0)),
          fc.integer(),
          fc.maxSafeNat(),
          fc.maxSafeNat().map(String),
          fc.string(),
        ),
        compare,
      ),
      { numRuns: RUNS },
    );
  });

  test("has a pattern that every kind of regular expression reads", () => {
    const { input, output } = kind["~standard"].jsonSchema;

    // Every text in a schema with a "^" is a pattern.
    const patterns = JSON.stringify([input({ target }), output({ target })])
      .split('"')
      .flatMap((text) => {
        if (!text.startsWith("^")) {
          return [];
        }

        return [text.replaceAll("\\\\", "\\")];
      });

    expect(patterns.length > 0 || kind === ids.invoice).toBe(true);

    for (const pattern of patterns) {
      expect(() => new RegExp(pattern)).not.toThrow();
      expect(() => new RegExp(pattern, "u")).not.toThrow();
      expect(() => new RegExp(pattern, "v")).not.toThrow();
    }
  });
});

test("the schema is the same for every version that has a pattern, and an unknown one is refused", () => {
  const { input } = ids.user["~standard"].jsonSchema;

  expect(input({ target: "draft-07" })).toEqual(input({ target }));
  expect(input({ target: "openapi-3.0" })).toEqual(input({ target }));

  expect(() =>
    input({ target: "draft-04" }),
  ).toThrowErrorMatchingInlineSnapshot(
    `[Error: Mint: there is no JSON Schema for "draft-04" here, only for draft-2020-12, draft-07, openapi-3.0.]`,
  );
});

test("this is what a tool or a model reads", () => {
  const read = ({ "~standard": { jsonSchema } }: AnyKind) => ({
    input: jsonSchema.input({ target }),
    output: jsonSchema.output({ target }),
  });

  expect(read(ids.user)).toEqual({
    input: {
      pattern:
        "^usr_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
      type: "string",
    },
    output: {
      pattern:
        "^usr_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
      type: "string",
    },
  });
  expect(read(ids.moved)).toEqual({
    input: {
      pattern:
        "^(mov_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}|mvd_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}|mov_[0-9a-f]{12}7[0-9a-f]{3}[89ab][0-9a-f]{15}|mover_[0-9a-f]{12}7[0-9a-f]{3}[89ab][0-9a-f]{15})$",
      type: "string",
    },
    output: {
      pattern:
        "^mov_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
      type: "string",
    },
  });
  expect(read(ids.customer)).toEqual({
    input: {
      pattern: "^cus_[!-~]{1,255}$",
      type: "string",
    },
    output: {
      pattern: "^cus_[!-~]{1,255}$",
      type: "string",
    },
  });
  expect(read(ids.invoice)).toEqual({
    input: {
      anyOf: [
        {
          maximum: 9007199254740991,
          minimum: 0,
          type: "integer",
        },
        {
          pattern:
            "^(0|[1-9][0-9]{0,14}|[1-8][0-9]{15}|900[0-6][0-9]{12}|9007[0-0][0-9]{11}|90071[0-8][0-9]{10}|900719[0-8][0-9]{9}|9007199[0-1][0-9]{8}|90071992[0-4][0-9]{7}|900719925[0-3][0-9]{6}|9007199254[0-6][0-9]{5}|90071992547[0-3][0-9]{4}|9007199254740[0-8][0-9]{2}|90071992547409[0-8][0-9]{1}|900719925474099[0-0]|9007199254740991)$",
          type: "string",
        },
      ],
    },
    output: {
      maximum: 9007199254740991,
      minimum: 0,
      type: "integer",
    },
  });
  expect(read(ids.either("user", "team"))).toEqual({
    input: {
      anyOf: [
        {
          pattern:
            "^usr_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
          type: "string",
        },
        {
          pattern:
            "^team_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
          type: "string",
        },
      ],
    },
    output: {
      anyOf: [
        {
          pattern:
            "^usr_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
          type: "string",
        },
        {
          pattern:
            "^team_[0-7][0-9a-hjkmnp-tv-z]{9}[ef][0-9a-hjkmnp-tv-z]{2}[89abr-tv][0-9a-hjkmnp-tv-z]{12}$",
          type: "string",
        },
      ],
    },
  });
});
