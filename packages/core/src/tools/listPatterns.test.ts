import { listPatterns } from "src/tools/listPatterns";
import { foreign } from "src/utils/foreign";
import { mint } from "src/utils/mint";
import { number } from "src/utils/number";
import { expect, test } from "vitest";

const ids = mint({
  kinds: {
    user: { prefix: "mbr", was: ["usr"] },
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const old = "usr_01h2xcejqtf2nbrexx3vqjhp41";
const today = "mbr_01h2xcejqtf2nbrexx3vqjhp41";

test("one side knows the old spellings, and the other only that of today", () => {
  const [input = "", ...more] = listPatterns(ids.user, "input");
  const [output = "", ...others] = listPatterns(ids.user, "output");

  expect([...more, ...others]).toEqual([]);
  expect(old).toMatch(new RegExp(input));
  expect(today).toMatch(new RegExp(input));
  expect(old).not.toMatch(new RegExp(output));
  expect(today).toMatch(new RegExp(output));
});

test("one of a few kinds has a pattern for each", () => {
  const [user = "", customer = "", ...others] = listPatterns(
    ids.either("user", "customer"),
    "output",
  );

  expect(others).toEqual([]);
  expect(today).toMatch(new RegExp(user));
  expect(today).not.toMatch(new RegExp(customer));
  expect("cus_Nf12").toMatch(new RegExp(customer));
});

test("a number is read as text, and is none", () => {
  const [input = ""] = listPatterns(ids.invoice, "input");

  expect("42").toMatch(new RegExp(input));
  expect("042").not.toMatch(new RegExp(input));
  expect(listPatterns(ids.invoice, "output")).toEqual([]);
});
