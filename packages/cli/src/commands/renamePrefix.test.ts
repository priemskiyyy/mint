import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import type { AnyIds, Declarations } from "@priemskiyyy/mint";
import { column, key } from "@priemskiyyy/mint-drizzle/postgres";
import * as sqlite from "@priemskiyyy/mint-drizzle/sqlite";
import { pgTable } from "drizzle-orm/pg-core";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { type } from "src/type.fixture";
import { describe, expect, test, vi } from "vitest";

const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr"] },
    team: { prefix: "team", was: [hex("team"), "group"] },
    note: hex("note"),
  },
});

const users = pgTable("users", { id: key(ids.user) });

const folders = pgTable("folders", {
  id: key(ids.folder),
  owner: column(ids.either("user", "team")),
  by: column(ids.user, { as: "uuid", name: "made by" }),
});

const groups = pgTable("groups", { members: column(ids.user).array() });

const trees = pgTable("trees", { users: column(ids.user).array().array() });

const files = sqliteTable("files", {
  owner: sqlite.column(ids.user),
  name: text(),
});

const rename = async (line: string, known: AnyIds | null = ids) => {
  const { code, out, err } = await type(`rename ${line}`, {
    modules: {
      ...(known === null ? {} : { "ids.ts": { ids: known } }),
      "postgres.ts": { folders, users },
      "sqlite.ts": { files },
      "both.ts": { users, files },
      "none.ts": { limit: 3 },
      "deep.ts": { trees },
      "lists.ts": { groups },
    },
  });

  return { code, out, err };
};

const read = async (line: string, known: AnyIds | null = ids) => {
  const { code, out, err } = await rename(`${line} --json`, known);
  const data: unknown = JSON.parse(out);

  expect({ code, err }).toEqual({ code: 0, err: "" });

  return data;
};

describe("which columns", () => {
  test("come from the tables, and a key is behind those that point to it", async () => {
    expect(await read("usr mbr --schema postgres.ts")).toMatchObject({
      kind: "user",
      database: "postgres",
      columns: ["folders.owner", "users.id"],
      todo: null,
    });
    expect(
      await read("usr mbr --schema sqlite.ts --database d1"),
    ).toMatchObject({ database: "d1", columns: ["files.owner"] });
  });

  test("can be typed, also beside the tables, and none is there twice", async () => {
    expect(
      await read(
        "usr mbr --schema postgres.ts --column app.links.user --column users.id",
      ),
    ).toMatchObject({
      columns: ["app.links.user", "users.id", "folders.owner"],
    });
  });

  test("are lists when the tables say so, also for one that was typed as none", async () => {
    expect(
      await read("usr mbr --schema lists.ts --column groups.members"),
    ).toMatchObject({ columns: ["groups.members[]"] });
  });

  test("keep a UUID without a prefix as it is, and that is said", async () => {
    const { out } = await rename("usr mbr --schema postgres.ts");

    expect(out).toContain(
      "-- folders.made by keeps the UUID without a prefix, so nothing changes there.",
    );
    expect(out).not.toContain('"made by" =');
  });
});

describe("which looks", () => {
  const COLUMN = "--column a.b --database sqlite";

  test.each([
    [
      "the old ones that the kind names",
      "usr mbr",
      {
        kind: "user",
        from: [{ form: "typeid", prefix: "usr" }],
        to: { form: "typeid", prefix: "mbr" },
        todo: null,
      },
    ],
    [
      "only another form",
      "team team",
      {
        kind: "team",
        from: [{ form: "hex", prefix: "team" }],
        to: { form: "typeid", prefix: "team" },
        todo: null,
      },
    ],
    [
      "a new prefix that the code does not know yet",
      "team crew",
      {
        kind: "team",
        from: [
          { form: "hex", prefix: "team" },
          { form: "typeid", prefix: "team" },
        ],
        to: { form: "typeid", prefix: "crew" },
        todo: 'team: { prefix: "crew", was: [hex("team"), "group", "team"] }',
      },
    ],
    [
      "the same in hex",
      "note memo",
      {
        kind: "note",
        from: [{ form: "hex", prefix: "note" }],
        to: { form: "hex", prefix: "memo" },
        todo: 'note: { ...hex("memo"), was: [hex("note")] }',
      },
    ],
  ])("%s", async (_, words, wanted) => {
    expect(await read(`${words} ${COLUMN}`)).toMatchObject(wanted);
  });

  test("two short ones, when nobody knows your kinds, and that is said", async () => {
    expect(await read(`usr mbr ${COLUMN}`, null)).toMatchObject({
      kind: null,
      from: [{ form: "typeid", prefix: "usr" }],
      to: { form: "typeid", prefix: "mbr" },
    });

    const { out } = await rename(`usr mbr ${COLUMN}`, null);

    expect(out).toContain("-- Nobody saw your kinds, so this moves only");
    expect((await rename(`usr mbr ${COLUMN}`)).out).not.toContain("Nobody saw");
  });

  test.each<[string, string, Declarations, string]>([
    [
      "every form of the old prefix",
      "usr mbr",
      { user: { prefix: "usr", was: [hex("usr")] } },
      'user: { prefix: "mbr", was: [hex("usr"), "usr"] }',
    ],
    [
      "the way back",
      "mbr usr",
      { user: { prefix: "mbr", was: ["usr"] } },
      'user: { prefix: "usr", was: ["mbr"] }',
    ],
    [
      "one beside kinds of every other form",
      "usr mbr",
      {
        user: "usr",
        note: { ...hex("note"), was: ["memo"] },
        customer: foreign("cus_"),
        device: uuid(),
        invoice: number(),
      },
      'user: { prefix: "mbr", was: ["usr"] }',
    ],
  ])(
    "%s, and the code that it asks for gives the same SQL",
    async (_, words, kinds, todo) => {
      const line = `${words} ${COLUMN}`;
      const before = await read(line, mint({ kinds }));

      expect(before).toMatchObject({ todo });

      const [from = "", to = ""] = words.split(" ");

      const user = {
        prefix: to,
        was: todo.includes("hex") ? [hex(from), from] : [from],
      };

      expect(
        await read(line, mint({ kinds: { ...kinds, user } })),
      ).toMatchObject({
        ...(typeof before === "object" ? before : {}),
        todo: null,
      });
    },
  );

  test("and it says what the code still needs", async () => {
    const { out } = await rename(`fol dir ${COLUMN}`);

    expect(out).toContain(
      '-- Your kinds need: folder: { prefix: "dir", was: ["fol"] }',
    );
  });
});

test("only for a D1 it begins no transaction, because that one has its own", async () => {
  const begins = async (database: string) => {
    const { out } = await rename(`usr mbr --column a.b --database ${database}`);

    return out.includes("\nBEGIN;\n") && out.endsWith("\nCOMMIT;");
  };

  expect(await begins("sqlite")).toBe(true);
  expect(await begins("d1")).toBe(false);
});

describe("it refuses", () => {
  const COLUMN = "--column a.b --database sqlite";

  test.each([
    ["", "From which prefix to which one?"],
    ["usr", "From which prefix to which one?"],
    [`fol mbr ${COLUMN}`, '"fol" is folder and "mbr" is user'],
    [
      `old mbr ${COLUMN}`,
      'If it was: user: { prefix: "mbr", was: ["usr", "old"] }',
    ],
    [
      `fol fol ${COLUMN}`,
      'If it was: folder: { prefix: "fol", was: [hex("fol")] }',
    ],
    [
      `foo bar ${COLUMN}`,
      'None of your kinds is written with "foo" or "bar" today.',
    ],
    [`usr Mbr ${COLUMN}`, "Mbr"],
    ["usr mbr --database sqlite", "In which columns?"],
    ["fol dir --schema sqlite.ts", "In which columns?"],
    ["usr mbr --column a.b", "Which one is it?"],
    ["usr mbr --column id --database sqlite", "such as users.id"],
    ["usr mbr --column a..b --database sqlite", "such as users.id"],
    ["usr mbr --column a.b.c.d --database sqlite", "such as users.id"],
    ["usr mbr --schema both.ts", "some of SQLite"],
    [
      "usr mbr --schema postgres.ts --database d1",
      "The tables are of postgres, and not of d1.",
    ],
    [
      "usr mbr --schema sqlite.ts --database postgres",
      "The tables are of sqlite, and not of postgres.",
    ],
    ["usr mbr --schema deep.ts", "trees.users holds lists of lists."],
    [
      "usr mbr --column a.b[] --database sqlite",
      "a.b[] is a list, and only Postgres has such columns.",
    ],
    ["usr mbr --schema none.ts", "exports no table with a column of Mint"],
    ["usr mbr --schema gone.ts", "gone.ts could not be loaded."],
  ])("%j", async (line, wanted) => {
    const { code, out, err } = await rename(line);

    expect({ code, out }).toEqual({ code: 2, out: "" });
    expect(err).toContain(wanted);
  });

  test.each<[string, Declarations, string]>([
    [
      "usr mbr",
      { user: "usr", member: { prefix: "mem", was: ["mbr"] } },
      "nobody could tell",
    ],
    ["usr gst", { user: "usr", guest: foreign("gst_") }, "nobody could tell"],
    ["cus mbr", { user: "mbr", customer: foreign("cus_") }, "nobody could"],
  ])(
    "%s, because another kind has one of them",
    async (words, kinds, wanted) => {
      const { code, out, err } = await rename(
        `${words} ${COLUMN}`,
        mint({ kinds }),
      );

      expect({ code, out }).toEqual({ code: 2, out: "" });
      expect(err).toContain(wanted);
    },
  );

  test("only another form, when nobody knows your kinds", async () => {
    const { code, err } = await rename(`usr usr ${COLUMN}`, null);

    expect(code).toBe(2);
    expect(err).toContain("nobody saw your kinds");
  });

  test("tables without your kinds", async () => {
    const { code, err } = await rename("usr mbr --schema postgres.ts", null);

    expect(code).toBe(2);
    expect(err).toContain("--schema needs your kinds, too.");
  });
});

test("without the border for Drizzle it asks for the columns", async () => {
  vi.doMock("@priemskiyyy/mint-drizzle/tools", () => {
    throw new Error("Cannot find package");
  });

  try {
    const { code, err } = await rename("usr mbr --schema postgres.ts");

    expect(code).toBe(2);
    expect(err).toContain("Name the columns yourself, with --column users.id.");
  } finally {
    vi.doUnmock("@priemskiyyy/mint-drizzle/tools");
  }
});
