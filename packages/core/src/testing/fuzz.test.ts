import { mint } from "src/index";
import { ids, makers } from "src/laws/ids.fixture";
import { smuggle } from "src/laws/smuggle.fixture";
import { fuzz } from "src/testing/fuzz";
import { describe, expect, test } from "vitest";

describe("fuzz", () => {
  test.each(makers)("agrees with $name", async ({ name, parse }) => {
    expect(
      await fuzz({
        ids,
        kind: smuggle<"user">(name),
        runs: 5000,
        takes: (value) => parse(value).status === "ok",
      }),
    ).toEqual([]);
  });

  test("finds what `attack` does not know, and names the shortest", async () => {
    const problems = await fuzz({
      ids,
      kind: "user",
      // Every sign may be one of TypeID, and the version is forgotten.
      takes: (value) =>
        /^usr_[0-7][0-9a-hjkmnp-tv-z]{25}$/.test(`${String(value)}`),
    });

    expect(problems).toEqual([
      'it takes an id with another letter in it: "usr_01mbzqgfg0ebfcm9sbqcygfnhm"',
      'it takes an id with two signs swapped: "usr_01mbzqgfg0eeb3e7vb8wge33gk"',
    ]);
  });

  test("finds a good ID that is refused", async () => {
    const problems = await fuzz({
      ids,
      kind: "user",
      takes: (value) => ids.user.is(value) && !`${value}`.endsWith("0"),
    });

    expect(problems.join()).toContain("it refuses a good id");
  });

  test("finds the same with the same seed, and the seed is of use", async () => {
    const ask = (seed: number) =>
      fuzz({ ids, kind: "user", seed, takes: () => true });

    expect(await ask(1)).toEqual(await ask(1));
    expect(await ask(1)).not.toEqual(await ask(2));
  });

  test("names the shortest text of a mistake, because that one is read", async () => {
    expect(
      await fuzz({ ids, kind: "user", takes: () => true, runs: 10_000 }),
    ).toContain('it takes the beginning of an id: ""');
  });

  test("works with a single kind", async () => {
    const one = mint({ kinds: { user: "usr" } });

    expect(await fuzz({ ids: one, kind: "user", takes: one.user.is })).toEqual(
      [],
    );
  });
});
