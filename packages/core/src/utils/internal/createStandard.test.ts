import { ids } from "src/laws/ids.fixture";
import { expect, test } from "vitest";

test("a schema library hears what is wrong, in words that a person can read", async () => {
  const messages = await Promise.all(
    [
      ids.user["~standard"].validate(7),
      ids.user["~standard"].validate(ids.team.create()),
      ids.user["~standard"].validate("usr_1"),
      ids.invoice["~standard"].validate("x"),
      ids.invoice["~standard"].validate(-1),
    ].map(async (answer) => {
      const { issues = [] } = await answer;

      return issues.map(({ message }) => message);
    }),
  );

  expect(messages.flat()).toEqual([
    "An ID of user is a text",
    "This is an ID of something else, and not of user",
    "This ID of user is broken",
    "An ID of invoice is a whole number",
    "This ID of invoice is broken",
  ]);
});

test("a schema gives the new spelling", async () => {
  const { validate, version, vendor } = ids.moved["~standard"];

  expect(await validate("mvd_01h2xcejqtf2nbrexx3vqjhp41")).toEqual({
    value: "mov_01h2xcejqtf2nbrexx3vqjhp41",
  });
  expect([version, vendor]).toEqual([1, "mint"]);
});
