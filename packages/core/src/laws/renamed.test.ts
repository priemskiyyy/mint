import fc from "fast-check";
import { hex, mint } from "src/index";
import { digits } from "src/laws/digits.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { createWrong } from "src/testing/internal/createWrong";
import { encode } from "src/utils/internal/encode";
import { toUuid } from "src/utils/internal/toUuid";
import { expect, test } from "vitest";

const after = mint({
  kinds: {
    member: { prefix: "mbr", was: ["usr", hex("usr"), hex("mbr")] },
    long: { ...hex("lon"), was: ["lon"] },
    folder: "fol",
  },
});

const spell = (one: string) => ({
  member: [`usr_${encode(one)}`, `usr_${one}`, `mbr_${one}`],
  long: [`lon_${encode(one)}`],
});

test("law 8: an old spelling is the same ID in the new one, and twice is the same as once", () => {
  fc.assert(
    fc.property(digits.seven, (one) => {
      const old = spell(one);

      for (const [kind, id, spellings] of [
        [after.member, `mbr_${encode(one)}`, old.member],
        [after.long, `lon_${one}`, old.long],
      ] satisfies [object, string, string[]][]) {
        for (const spelling of [...spellings, id]) {
          expect(kind.parse(spelling)).toEqual({ status: "ok", id });
          expect(after.which(spelling)).toEqual({
            status: "ok",
            kind: kind.name,
            id,
          });
        }

        expect(kind.from(toUuid(one))).toEqual({ status: "ok", id });
      }
    }),
    { numRuns: RUNS },
  );
});

test("law 8: `is` and `keys` change nothing, so an old spelling is none yet", () => {
  fc.assert(
    fc.property(digits.seven, (one) => {
      const id = `mbr_${encode(one)}`;

      const object = Object.fromEntries(
        [id, ...spell(one).member].map((key) => [key, true]),
      );

      expect(spell(one).member.filter(after.member.is)).toEqual([]);
      expect(after.member.is(id)).toBe(true);
      expect(after.member.keys(object)).toEqual([id]);
    }),
    { numRuns: RUNS },
  );
});

test("a broken old ID stays broken", () => {
  const [short, long] = [
    "usr_01h2xcejqtf2nbrexx3vqjhp41",
    "usr_0188bac74afa78aabc3bbd1eef28d881",
  ];

  for (const id of [short, long]) {
    expect(after.member.parse(id).status).toBe("ok");

    for (const [what, value] of createWrong({ prefix: "usr" }, id, [
      after.folder.create(),
    ])) {
      expect(after.member.parse(value).status, what).toBe("invalid");
    }
  }
});

test("only new ones are made", () => {
  expect(after.member.create()).toMatch(/^mbr_[0-9a-z]{26}$/);
  expect(after.long.create()).toMatch(/^lon_[0-9a-f]{32}$/);
});
