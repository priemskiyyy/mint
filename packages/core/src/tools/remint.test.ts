import { remint } from "src/tools/remint";
import type { Id } from "src/types/Id";
import { mint } from "src/utils/mint";
import { expect, expectTypeOf, test } from "vitest";

const DAY = 86_400_000;

let drawn = 0;

const ids = mint({
  kinds: { folder: "fol", user: { prefix: "mbr", was: ["usr"] } },
  now: () => DAY,
  random: (bytes) => {
    drawn += 1;
    bytes.fill(drawn);
  },
});

test("the kinds are the same, and the clock is the new one", () => {
  const later = remint(ids, { now: () => 2 * DAY });
  const id = later.folder.create();

  expectTypeOf(id).toEqualTypeOf<Id<"folder">>();
  expect(ids.folder.at(id)).toEqual(new Date(2 * DAY));
  expect(later.folder.at(ids.folder.create())).toEqual(new Date(DAY));
  expect(later.user.parse("usr_01h2xcejqtf2nbrexx3vqjhp41")).toEqual({
    status: "ok",
    id: "mbr_01h2xcejqtf2nbrexx3vqjhp41",
  });
});

test("what is left out stays as it was", () => {
  const before = drawn;
  const other = remint(ids, {});

  expect(ids.folder.at(other.folder.create())).toEqual(new Date(DAY));
  expect(drawn).toBeGreaterThan(before);
});

test("the random is the new one", () => {
  const before = drawn;
  const other = remint(ids, { random: (bytes) => bytes.fill(0xab) });

  expect(other.folder.uuid(other.folder.create())).toMatch(/abababababab$/);
  expect(drawn).toBe(before);
});
