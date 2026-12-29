import { foreign, mint } from "@priemskiyyy/mint";
import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import type { Io } from "src/types/Io";
import { expect, test } from "vitest";

/** Processes that say what they are given, one after the other. */
const stress = (line: string, lists: string[][], kinds: unknown = ids) => {
  const asked: string[][] = [];

  const start: Io["start"] = async function* (words) {
    asked.push(words);
    yield* await Promise.resolve(lists[asked.length - 1] ?? []);
  };

  return type(line, { modules: { "ids.ts": { ids: kinds } }, start }).then(
    ({ code, out, err }) => ({ code, said: out + err, asked }),
  );
};

/** IDs of one millisecond, so that every process shares it. */
const make = (amount: number) => {
  const now = Date.now();
  const { folder } = mint({ kinds: { folder: "fol" }, now: () => now });

  return Array.from({ length: amount }, () => folder.create());
};

test("asks as many processes as you want for a part of the IDs each", async () => {
  const [one = "", two = "", three = "", four = ""] = make(4);

  expect(
    await stress("stress --processes 2 --runs 200", [
      [one, three],
      [two, four],
    ]),
  ).toEqual({
    code: 0,
    said: "Made 4 IDs in 2 processes. In 1 millisecond, two of them worked at once.\n\nNo problem was found.",
    asked: [
      ["create", "folder", "--runs", "100", "--ids", "ids.ts"],
      ["create", "folder", "--runs", "100", "--ids", "ids.ts"],
    ],
  });
});

test("finds an ID that two processes made, and one that does not grow", async () => {
  const [one = "", two = "", three = ""] = make(3);
  const line = "stress --processes 2 --runs 200";

  const twice = await stress(line, [
    [one, two],
    [two, three],
  ]);

  expect(twice.code).toBe(1);
  expect(twice.said).toContain("two processes made the same ID");

  const back = await stress(line, [[two, one], [three]]);

  expect(back.said).toContain("an ID is not greater than the one before it");
});

test("one process that makes an ID twice is one, and not two", async () => {
  const [one = ""] = make(1);

  const { code, said } = await stress("stress --processes 1 --runs 200", [
    [one, one],
  ]);

  expect(code).toBe(1);
  expect(said).toContain("an ID is not greater than the one before it");
  expect(said).not.toContain("two processes");
});

test("proves nothing when the processes never met", async () => {
  const [early = ""] = make(1);
  const late = ids.folder.since(new Date(Date.now() + 5000));

  const apart = await stress("stress --processes 2 --runs 200", [
    [early],
    [late],
  ]);

  expect(apart.code).toBe(2);
  expect(apart.said).toContain("never made an ID in the same millisecond");

  // One alone has nobody to meet.
  expect(
    await stress("stress --processes 1 --runs 200", [[early]]),
  ).toMatchObject({ code: 0 });
});

test("says when the random numbers are not random, which no two processes can see", async () => {
  const stuck = mint({
    kinds: { folder: "fol" },
    random: (bytes) => {
      crypto.getRandomValues(bytes);
      bytes.fill(255, 15);
    },
  });

  const [one = "", two = ""] = make(2);

  const { code, said } = await stress(
    "stress --processes 2 --runs 400",
    [[one], [two]],
    stuck,
  );

  expect(code).toBe(1);
  expect(said).toContain("the random numbers are not random");
});

test("needs a kind whose IDs we make", async () => {
  const theirs = mint({ kinds: { customer: foreign("cus_") } });

  expect(await stress("stress", [], theirs)).toMatchObject({
    code: 2,
    said: "ids.ts has no kind whose IDs we make, so there is nothing to test.",
  });
});
