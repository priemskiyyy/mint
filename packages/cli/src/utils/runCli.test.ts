import { mint } from "@priemskiyyy/mint";
import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import { COMMANDS } from "src/utils/COMMANDS";
import { describe, expect, test } from "vitest";

const app = { modules: { "ids.ts": { ids } } };

test("the help names every command and every option", async () => {
  for (const line of ["--help", "-h", "check --help"]) {
    const { code, out, err } = await type(line);

    expect({ code, err }).toEqual({ code: 0, err: "" });

    for (const name of COMMANDS.keys()) {
      expect(out).toContain(`mint ${name}`);
    }
  }
});

test.each([
  ["", "What should it do?"],
  ["explode", 'There is no command "explode".'],
  ["explain one two", '"two" is one word too many for explain.'],
  ["explain one --runs 3", "--runs means nothing to explain."],
  ["explain one --strange", "Unknown option '--strange'"],
  ["stress --runs 0", '--runs is a whole number from 1, and not "0".'],
  ["stress --processes two", "--processes is a whole number"],
  ["rename a b --database oracle", "--database is postgres, sqlite or d1"],
])("whoever types %j gets the help and a 2", async (line, wanted) => {
  const { code, out, err } = await type(line, app);

  expect({ code, out }).toEqual({ code: 2, out: "" });
  expect(err).toContain(wanted);
  expect(err).toContain("Usage:");
});

describe("your mint", () => {
  test("is the one called `ids`, when a file has several", async () => {
    const other = mint({ kinds: { page: "page" } });

    const create = (exported: object) =>
      type("create folder", { modules: { "ids.ts": exported } });

    expect((await create({ other, ids })).code).toBe(0);

    const { code, err } = await create({ other, more: ids });

    expect(code).toBe(2);
    expect(err).toContain("exports more than one mint: other, more.");
  });

  test("can be in any file", async () => {
    const { code } = await type("create folder --ids app/kinds.ts", {
      modules: { "app/kinds.ts": { limit: 3, ids } },
    });

    expect(code).toBe(0);
  });

  test.each([
    ["create folder", {}, "Where are your kinds?"],
    ["create folder --ids gone.ts", {}, "gone.ts could not be loaded."],
    [
      "create folder",
      { modules: { "ids.ts": { limit: 3 } } },
      "ids.ts exports no mint. It needs:",
    ],
    [
      "create folder",
      // What looks like one is none.
      { modules: { "ids.ts": { ids: { which: () => ({}) } } } },
      "Mint: ",
    ],
  ])("is missed by %j", async (line, given, wanted) => {
    const { code, out, err } = await type(line, given);

    expect({ code, out }).toEqual({ code: 2, out: "" });
    expect(err).toContain(wanted);
  });
});
