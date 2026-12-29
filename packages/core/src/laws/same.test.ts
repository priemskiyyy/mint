import fc from "fast-check";
import { digits } from "src/laws/digits.fixture";
import { ids, makers } from "src/laws/ids.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { toUuid } from "src/utils/internal/toUuid";
import { describe, expect, test } from "vitest";

describe.each(makers)("law 1 and 4, $name", (kind) => {
  test("what `create` makes, `parse` takes, and it is the same text", () => {
    for (let run = 0; run < RUNS; run += 1) {
      const id = kind.create();

      expect(kind.parse(id)).toEqual({ status: "ok", id });
      expect(kind.is(id)).toBe(true);
    }
  });

  test("an ID and its UUID are the same thing", () => {
    fc.assert(
      fc.property(digits.seven, (one) => {
        const parsed = kind.from(toUuid(one));

        if (parsed.status === "invalid") {
          throw new Error(`refused, because ${parsed.because}`);
        }

        expect(kind.uuid(parsed.id)).toBe(toUuid(one));
        expect(kind.parse(parsed.id)).toEqual(parsed);
        expect(kind.is(parsed.id)).toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  test("a UUID that is no UUID is no ID", () => {
    for (const wrong of [
      "",
      "0188bac7",
      "0188bac7-4afa-78aa-bc3b-bd1eef28d88",
      "0188bac7-4afa-78aa-bc3b-bd1eef28d8811",
      "0188BAC7-4AFA-78AA-BC3B-BD1EEF28D881",
      "0188bac74afa78aabc3bbd1eef28d881",
      "{0188bac7-4afa-78aa-bc3b-bd1eef28d881}",
      "0188bac7-4afa-78aa-bc3b-bd1eef28d881\n",
      "0188bac7-4afa-08aa-bc3b-bd1eef28d881",
      "0188bac7-4afa-98aa-bc3b-bd1eef28d881",
      "0188bac7-4afa-78aa-cc3b-bd1eef28d881",
      "00000000-0000-0000-0000-000000000000",
      "ffffffff-ffff-ffff-ffff-ffffffffffff",
    ]) {
      expect(kind.from(wrong), wrong).toEqual({
        status: "invalid",
        because: "broken",
      });
    }
  });
});

test("only a bare UUID may be of another version, because the others have a time in them", () => {
  fc.assert(
    fc.property(digits.other, (one) => {
      const uuid = toUuid(one);

      expect(ids.device.from(uuid)).toEqual({ status: "ok", id: uuid });
      expect(ids.user.from(uuid)).toEqual({
        status: "invalid",
        because: "broken",
      });
      expect(ids.old.from(uuid)).toEqual({
        status: "invalid",
        because: "broken",
      });
    }),
    { numRuns: RUNS },
  );
});
