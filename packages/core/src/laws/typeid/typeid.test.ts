import { mint } from "src/index";
import { readExamples } from "src/laws/typeid/readExamples.fixture";
import { decode } from "src/utils/internal/decode";
import { encode } from "src/utils/internal/encode";
import { toDigits } from "src/utils/internal/toDigits";
import { expect, test } from "vitest";

const ids = mint({ kinds: { one: "prefix", two: "pre_fix" } });
const valid = readExamples("valid.json");
const invalid = readExamples("invalid.json");

test("nobody has emptied the examples", () => {
  expect(valid.length).toBeGreaterThan(5);
  expect(invalid.length).toBeGreaterThan(15);
});

test.each(valid)("reads and writes what TypeID calls $name", (example) => {
  if (!("uuid" in example) || typeof example.uuid !== "string") {
    throw new Error("A valid example has a UUID.");
  }

  const digits = toDigits(example.uuid);
  const suffix = example.typeid.slice(-26);

  expect(encode(digits)).toBe(suffix);
  expect(decode(suffix)).toBe(digits);
});

test.each(invalid)("refuses what TypeID refuses: $name", ({ typeid }) => {
  expect(ids.one.is(typeid)).toBe(false);
  expect(ids.two.is(typeid)).toBe(false);
  expect(ids.which(typeid)).toEqual({ status: "invalid" });
});

test("writes the example of version 7 as TypeID does", () => {
  expect(ids.one.from("0188bac7-4afa-78aa-bc3b-bd1eef28d881")).toEqual({
    status: "ok",
    id: "prefix_01h2xcejqtf2nbrexx3vqjhp41",
  });
});
