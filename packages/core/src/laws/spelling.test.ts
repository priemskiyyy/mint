import fc from "fast-check";
import { digits } from "src/laws/digits.fixture";
import { ids, makers } from "src/laws/ids.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { createWrong } from "src/testing/internal/createWrong";
import { decode } from "src/utils/internal/decode";
import { encode } from "src/utils/internal/encode";
import { toUuid } from "src/utils/internal/toUuid";
import { describe, expect, test } from "vitest";

const SIGNS =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_- %é";

const createId = ({ from }: (typeof makers)[number], one: string) => {
  const parsed = from(toUuid(one));

  if (parsed.status === "invalid") {
    throw new Error(`refused, because ${parsed.because}`);
  }

  return parsed.id;
};

describe.each(makers)("law 5: an ID of $name has one spelling", (kind) => {
  test("nothing that is known to arrive is taken", () => {
    const others = makers.flatMap((other) => {
      if (other === kind) {
        return [];
      }

      return [other.create()];
    });

    for (const [what, value] of createWrong(kind, kind.create(), others)) {
      expect(kind.is(value), what).toBe(false);
      expect(kind.parse(value).status, what).toBe("invalid");
    }
  });

  test("every sign in every place is refused, or it is another UUID", () => {
    fc.assert(
      fc.property(digits.seven, (one) => {
        const id = createId(kind, one);

        const changed = Array.from(id).flatMap((_, at) =>
          Array.from(
            SIGNS,
            (sign) => `${id.slice(0, at)}${sign}${id.slice(at + 1)}`,
          ),
        );

        // Only the ID itself is left, once for each of its signs that is tried.
        for (const other of changed.filter(kind.is)) {
          expect(kind.uuid(`${other}`) === toUuid(one), `${other}`).toBe(
            other === id,
          );
        }
      }),
      { numRuns: 5 },
    );
  });
});

test("a TypeID is taken when its UUID is one of version 7, and never else", () => {
  const seven = /^.{12}7.{3}[89ab]/;

  fc.assert(
    fc.property(fc.oneof(digits.any, digits.seven, digits.other), (one) => {
      const isSeven = seven.test(one);

      expect(ids.user.is(`usr_${encode(one)}`)).toBe(isSeven);
      expect(ids.old.is(`old_${one}`)).toBe(isSeven);
      expect(decode(encode(one))).toBe(one);
    }),
    { numRuns: RUNS * 5 },
  );
});

test("a number has one spelling, too", () => {
  for (const [value, answer] of [
    [0, { status: "ok", id: 0 }],
    ["0", { status: "ok", id: 0 }],
    [42, { status: "ok", id: 42 }],
    ["42", { status: "ok", id: 42 }],
    [2 ** 53 - 1, { status: "ok", id: 2 ** 53 - 1 }],
    ["9007199254740991", { status: "ok", id: 2 ** 53 - 1 }],
    ["9007199254740992", { status: "invalid", because: "broken" }],
    ["042", { status: "invalid", because: "not a number" }],
    ["-1", { status: "invalid", because: "not a number" }],
    ["1e3", { status: "invalid", because: "not a number" }],
    [" 1", { status: "invalid", because: "not a number" }],
    ["1\n", { status: "invalid", because: "not a number" }],
    ["١", { status: "invalid", because: "not a number" }],
    ["", { status: "invalid", because: "not a number" }],
    [null, { status: "invalid", because: "not a number" }],
    [undefined, { status: "invalid", because: "not a number" }],
    [true, { status: "invalid", because: "not a number" }],
    [[1], { status: "invalid", because: "not a number" }],
    [-1, { status: "invalid", because: "broken" }],
    [-0, { status: "invalid", because: "broken" }],
    [1.5, { status: "invalid", because: "broken" }],
    [2 ** 53, { status: "invalid", because: "broken" }],
    [Number.NaN, { status: "invalid", because: "broken" }],
    [Number.POSITIVE_INFINITY, { status: "invalid", because: "broken" }],
  ]) {
    expect(ids.invoice.parse(value), `${String(value)}`).toEqual(answer);
    // It changes nothing, so a text is not the number yet.
    expect(ids.invoice.is(value)).toBe(
      typeof value === "number" && ids.invoice.parse(value).status === "ok",
    );
  }
});

test("an ID of somebody else is its prefix and up to 255 visible signs", () => {
  for (const [value, answer] of [
    ["cus_Nf12", { status: "ok", id: "cus_Nf12" }],
    ["cus_1", { status: "ok", id: "cus_1" }],
    ["cus_a_b-c.d/e", { status: "ok", id: "cus_a_b-c.d/e" }],
    [`cus_${"x".repeat(255)}`, { status: "ok", id: `cus_${"x".repeat(255)}` }],
    [`cus_${"x".repeat(256)}`, { status: "invalid", because: "broken" }],
    ["cus_", { status: "invalid", because: "broken" }],
    ["cus_a b", { status: "invalid", because: "broken" }],
    ["cus_a\n", { status: "invalid", because: "broken" }],
    ["cus_é", { status: "invalid", because: "broken" }],
    ["sub_Nf12", { status: "invalid", because: "another kind" }],
    ["", { status: "invalid", because: "another kind" }],
    [12, { status: "invalid", because: "not a string" }],
  ]) {
    expect(ids.customer.parse(value), `${String(value)}`).toEqual(answer);
  }
});
