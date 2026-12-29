import fc from "fast-check";
import { hex, mint } from "src/index";
import type { Deed } from "src/laws/Life.fixture";
import { liveLife } from "src/laws/liveLife.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { tellLife } from "src/laws/tellLife.fixture";
import { expect, test } from "vitest";

// A life with 60 busy moments would take a while.
const deed = fc.oneof(
  { weight: 1, arbitrary: fc.constant<Deed>("is busy") },
  {
    weight: 20,
    arbitrary: fc.constantFrom<Deed>(
      "stands still",
      "ticks",
      "jumps",
      "slips back",
      "loses a day",
    ),
  },
);

test("law 3: long lives end where the rule says", () => {
  fc.assert(
    fc.property(fc.array(deed, { maxLength: 60 }), (deeds) => {
      const places: unknown[] = [];

      liveLife()({ deeds }, (checkpoint, value) => {
        if (checkpoint === "place") {
          places.push(value);
        }

        if (checkpoint === "grows") {
          expect(value).toBe(true);
        }
      });

      expect(places).toEqual(tellLife({ deeds }));
    }),
    { numRuns: RUNS / 20 },
  );
});

test("law 3: they are in order as text, compared sign by sign", () => {
  const still = mint({
    kinds: { short: "sho", long: hex("lon") },
    now: () => 5,
  });

  for (const { create } of [still.short, still.long]) {
    const all = Array.from({ length: 20_000 }, () => create());

    expect([...all].sort()).toEqual(all);
    expect(new Set(all).size).toBe(all.length);
  }
});

test.each(["now", "random"])(
  "law 3: also when `%s` makes some itself, in the middle of another one",
  (where) => {
    const made: string[] = [];
    let isInside = false;

    const interrupt = (name: string) => {
      if (name !== where || isInside) {
        return;
      }

      isInside = true;
      made.push(ids.short.create(), ids.short.create());
      isInside = false;
    };

    const ids = mint({
      kinds: { short: "sho" },
      now: () => {
        interrupt("now");

        return 5;
      },
      random: (bytes) => {
        crypto.getRandomValues(bytes);
        interrupt("random");
      },
    });

    for (const _ of Array.from({ length: 20 })) {
      made.push(ids.short.create());
    }

    expect(made).toHaveLength(60);
    expect([...made].sort()).toEqual(made);
    expect(new Set(made).size).toBe(made.length);
  },
);
