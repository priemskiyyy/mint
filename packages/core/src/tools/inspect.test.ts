import { inspect } from "src/tools/inspect";
import { smuggle } from "src/laws/smuggle.fixture";
import { foreign } from "src/utils/foreign";
import { hex } from "src/utils/hex";
import { mint } from "src/utils/mint";
import { number } from "src/utils/number";
import { uuid } from "src/utils/uuid";
import { expect, test } from "vitest";

test("says what every kind was declared with, and nothing left out", () => {
  const ids = mint({
    kinds: {
      folder: "fol",
      user: { prefix: "mbr", was: ["usr", hex("usr")] },
      note: hex("note"),
      customer: foreign("cus_"),
      device: uuid(),
      invoice: number(),
    },
  });

  expect(inspect(ids)).toEqual([
    { name: "folder", form: "typeid", prefix: "fol", was: [] },
    {
      name: "user",
      form: "typeid",
      prefix: "mbr",
      was: [
        { form: "typeid", prefix: "usr" },
        { form: "hex", prefix: "usr" },
      ],
    },
    { name: "note", form: "hex", prefix: "note", was: [] },
    { name: "customer", form: "foreign", prefix: "cus_", was: [] },
    { name: "device", form: "uuid", prefix: "", was: [] },
    { name: "invoice", form: "number", prefix: "", was: [] },
  ]);
});

test("a copy of a mint has lost how it was made, and hears so", () => {
  const ids = mint({ kinds: { folder: "fol" } });

  expect(() => inspect({ ...ids })).toThrowErrorMatchingInlineSnapshot(
    `[TypeError: Mint: these are no kinds. Give what \`mint()\` returned, and not a copy of it.]`,
  );
  expect(() => inspect(smuggle({}))).toThrow("these are no kinds");
});
