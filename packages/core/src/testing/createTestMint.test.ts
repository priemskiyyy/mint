import { mint } from "src/index";
import { ids } from "src/laws/ids.fixture";
import { smuggle } from "src/laws/smuggle.fixture";
import { createTestMint } from "src/testing/createTestMint";
import type { TestMintOptions } from "src/types/TestMintOptions";
import { expect, test, vi } from "vitest";

test("the same IDs in every run", () => {
  const one = createTestMint(ids);

  // Written down, so that a new version of Mint does not change the snapshots of an app.
  expect([
    one.user.make(1),
    one.user.make(2),
    one.old.make(1),
    one.device.make(1),
    one.user.create(),
    one.team.create(),
  ]).toEqual([
    "usr_01mbzqgfg0e008000000000001",
    "usr_01mbzqgfg0e008000000000002",
    "old_01a2ff783e0070008000000000000001",
    "01a2ff78-3e00-7000-8000-000000000001",
    "usr_01mbzqgfg0e1kr1zbkxtcdnk2e",
    "team_01mbzqgfg0e1m9t1yajhg1cbsf",
  ]);

  const two = createTestMint(ids);

  expect(two.user.make(1)).toBe(one.user.make(1));
  expect(two.user.create()).toBe(createTestMint(ids).user.create());
});

test("another seed gives other IDs", () => {
  const made = [1, 2, 3, -1, 0, 2 ** 40].map((seed) =>
    createTestMint(ids, { seed }).user.create(),
  );

  expect(new Set(made).size).toBeGreaterThan(4);
});

test("`make` counts, and gives good IDs in order", () => {
  const { user } = createTestMint(ids);
  const all = [0, 1, 2, 31, 32, 1000, Number.MAX_SAFE_INTEGER].map(user.make);

  expect([...all].sort()).toEqual(all);
  expect(new Set(all).size).toBe(all.length);
  expect(all.filter(ids.user.is)).toEqual(all);
});

test.each([-1, 1.5, Number.NaN, 2 ** 53])("`make(%s)` is refused", (count) => {
  expect(() => createTestMint(ids).user.make(count)).toThrow(RangeError);
});

test("only kinds that we make have `make`", () => {
  const all = createTestMint(ids);

  expect("make" in all.device).toBe(true);
  expect("make" in all.customer).toBe(false);
  expect("make" in all.invoice).toBe(false);
});

test("the time stands still, where somebody puts it", () => {
  const now = "2030-02-03T04:05:06.007Z";

  for (const moment of [now, new Date(now)]) {
    const { user } = createTestMint(ids, { now: moment });

    expect(user.at(user.make(1)).toISOString()).toBe(now);
    expect(user.at(user.create()).toISOString()).toBe(now);
  }
});

test("a clock that the test moves is read for every new ID", () => {
  let clock = 1000;
  const { user } = createTestMint(ids, { now: () => clock });

  expect(user.at(user.create()).getTime()).toBe(1000);
  clock = 5000;
  expect(user.at(user.create()).getTime()).toBe(5000);
});

test.each<TestMintOptions>([{ now: "tomorrow" }, { now: () => -1 }])(
  "a time that is none is said: %s",
  (options) => {
    const { user } = createTestMint(ids, options);

    expect(() => user.make(1)).toThrow(
      expect.objectContaining({ code: "broken clock" }),
    );
    expect(() => user.create()).toThrow(
      expect.objectContaining({ code: "broken clock" }),
    );
  },
);

test("the app itself is left alone", () => {
  const app = mint({ kinds: { user: "usr" }, now: () => 5 });

  createTestMint(app);

  expect("make" in app.user).toBe(false);
  expect(app.user.at(app.user.create()).getTime()).toBe(5);
});

test("a copy of the kinds is none, and that is said", () => {
  expect(() =>
    createTestMint(smuggle<typeof ids>({ ...ids })),
  ).toThrowErrorMatchingInlineSnapshot(
    `[TypeError: Mint: these are no kinds. Give what \`mint()\` returned, and not a copy of it.]`,
  );
});

test("a bundler may ship Mint twice, and the other copy is found, too", async () => {
  vi.resetModules();

  const copy = await import("src/testing/createTestMint");

  expect(copy.createTestMint).not.toBe(createTestMint);
  expect(copy.createTestMint(ids).user.make(1)).toBe(
    createTestMint(ids).user.make(1),
  );
});
