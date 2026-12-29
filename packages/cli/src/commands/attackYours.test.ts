import { attack } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import { expect, test } from "vitest";

const careful = () =>
  attack({ ids, kind: "folder", takes: (value) => ids.folder.is(value) });

const run = (attacks: unknown) =>
  type("attack attacks.ts", { modules: { "attacks.ts": attacks } });

test("runs every attack that the file exports, also one that has begun", async () => {
  expect(await run({ open: careful, move: careful() })).toMatchObject({
    code: 0,
    out: "Ran 2 attacks: open, move.\n\nNo problem was found.",
  });
});

test("says what your code took, and in which attack", async () => {
  const careless = () =>
    attack({
      ids,
      kind: "folder",
      takes: (value) => typeof value === "string" && value.startsWith("fol_"),
    });

  const { code, out } = await run({ open: careful, move: careless });

  expect(code).toBe(1);
  expect(out).toContain("  move: it takes an id that is cut off");
  expect(out).not.toContain("open: ");
});

test.each([
  [{}, "attacks.ts exports no attack."],
  [undefined, "attacks.ts exports no attack."],
  [{ open: () => "fine" }, '"open" gives no list of problems'],
  [{ limit: [3] }, '"limit" gives no list of problems'],
])("a file without attacks is no good answer: %j", async (attacks, wanted) => {
  const { code, err } = await run(attacks);

  expect(code).toBe(2);
  expect(err).toContain(wanted);
});

test("the file is needed, and has to be there", async () => {
  const cases = [
    ["attack", "Which file?"],
    ["attack nowhere.ts", "nowhere.ts could not be loaded."],
  ];

  for (const [line = "", wanted = ""] of cases) {
    const { code, err } = await type(line);

    expect(code).toBe(2);
    expect(err).toContain(wanted);
  }
});
