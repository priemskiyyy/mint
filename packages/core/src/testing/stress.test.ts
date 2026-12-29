import { foreign, mint } from "src/index";
import type { Random } from "src/index";
import { ids } from "src/laws/ids.fixture";
import { stress } from "src/testing/stress";
import { describe, expect, test } from "vitest";

/** One bit that is always set. */
const stuck: Random = (bytes) => {
  crypto.getRandomValues(bytes);
  bytes.set([255], 12);
};

/** The same numbers again after 256 times, as from a small seed. */
const createTurning = (): Random => {
  let turn = 0;

  return (bytes) => {
    turn += 1;
    bytes.fill(turn % 256);
    bytes.set([1], 0);
  };
};

describe("stress", () => {
  test("finds nothing here", async () => {
    expect(await stress({ ids })).toEqual([]);
  });

  test("finds nothing when the clock stands still", async () => {
    const still = mint({ kinds: { user: "usr", old: "old" }, now: () => 5 });

    expect(await stress({ ids: still, runs: 20_000 })).toEqual([]);
  });

  test("finds random numbers that are not random", async () => {
    expect(
      await stress({
        ids: mint({ kinds: { user: "usr" }, random: stuck }),
        runs: 1000,
      }),
    ).toEqual([
      "the random numbers are not random: 8 of 62 bits are set too often or too seldom",
    ]);
  });

  test("finds random numbers that repeat", async () => {
    expect(
      await stress({
        ids: mint({ kinds: { user: "usr" }, random: createTurning() }),
        runs: 1000,
      }),
    ).toContain("the random numbers repeat");
  });

  test("finds a kind that somebody broke", async () => {
    const broken = mint({ kinds: { user: "usr", team: "team" } });

    Object.assign(broken, {
      which: () => ({ status: "invalid" }),
      user: {
        ...broken.user,
        is: () => false,
        from: () => ({ status: "invalid", because: "broken" }),
        uuid: () => "00000000-0000-7000-8000-000000000000",
      },
    });

    expect(await stress({ ids: broken, runs: 10 })).toEqual(
      expect.arrayContaining([
        "user refuses an id that it made",
        "user loses an id on its way to a uuid and back",
        "`which` does not know an id of user",
        "`which` does not know an id of team",
        "an id is not greater than the one before it",
      ]),
    );
  });

  test("has nothing to do without a kind of ours", async () => {
    await expect(
      stress({ ids: mint({ kinds: { customer: foreign("cus_") } }) }),
    ).rejects.toThrowErrorMatchingInlineSnapshot(
      `[TypeError: Mint: there is no kind here whose IDs we make, so there is nothing to test.]`,
    );
  });
});
