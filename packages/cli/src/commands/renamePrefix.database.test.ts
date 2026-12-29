import { hex, mint } from "@priemskiyyy/mint";
import type { AnyIds } from "@priemskiyyy/mint";
import { createTestMint } from "@priemskiyyy/mint/testing";
import { column, key } from "@priemskiyyy/mint-drizzle/postgres";
import { pgSchema, pgTable } from "drizzle-orm/pg-core";
import fc from "fast-check";
import { DatabaseSync } from "node:sqlite";
import { openDatabase } from "src/openDatabase.fixture";
import type { Database } from "src/types/Database";
import type { Opened } from "src/types/Opened";
import { type } from "src/type.fixture";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const DATABASES: Database[] = ["postgres", "d1", "sqlite"];

const move = async (line: string, ids?: AnyIds) => {
  const { code, out, err } = await type(
    `rename ${line}`,
    ids === undefined ? {} : { modules: { "ids.ts": { ids } } },
  );

  expect(err).toBe("");
  expect(code).toBe(0);

  return out;
};

const writeAll = (table: string, rows: (string | null)[][]) => {
  const values = rows.map((row) =>
    row
      .map((value) => {
        if (value === null) {
          return "NULL";
        }

        return `'${value.replaceAll("'", "''")}'`;
      })
      .join(", "),
  );

  return `INSERT INTO ${table} VALUES ${values.map((row) => `(${row})`).join(", ")}`;
};

const short = createTestMint(mint({ kinds: { user: "usr" } }), { seed: 1 });
const long = createTestMint(mint({ kinds: { user: hex("usr") } }), { seed: 1 });

const SIGNS = Array.from({ length: 95 }, (_, sign) =>
  String.fromCharCode(32 + sign),
).filter((sign) => !";".includes(sign));

/** IDs of both forms, and the same with one sign changed, too much or too little. */
const anyText = fc
  .record({
    id: fc.oneof(
      fc.nat(5000).map((seed) => short.user.make(seed)),
      fc.nat(5000).map((seed) => long.user.make(seed)),
    ),
    change: fc.constantFrom("none", "none", "sign", "more", "less", "capital"),
    at: fc.nat(40),
    sign: fc.oneof(
      fc.constantFrom(..."0123456789abcdefghijklmnopqrstuvwxyz"),
      fc.constantFrom(...SIGNS),
    ),
  })
  .map(({ id, change, at, sign }) => {
    const place = at % id.length;

    const changes: { [name: string]: string } = {
      none: id,
      sign: id.slice(0, place) + sign + id.slice(place + 1),
      more: id.slice(0, place) + sign + id.slice(place),
      less: id.slice(0, place) + id.slice(place + 1),
      capital: id.toUpperCase(),
    };

    return changes[change] ?? id;
  });

const ids = mint({
  kinds: { user: { prefix: "mbr", was: ["usr", hex("usr")] } },
});

/** One ID, and at every place every sign that could stand there. */
const listNeighbours = (id: string) =>
  Array.from(id).flatMap((_, place) =>
    Array.from(
      "0123456789abcdefghijklmnopqrstuvwxyz",
      (sign) => id.slice(0, place) + sign + id.slice(place + 1),
    ),
  );

const ROWS = Array.from({ length: 30 }, (_, row) => row);

describe.each(DATABASES)("in a real %s", (name) => {
  const state: { opened?: Opened } = {};

  const open = () => {
    if (state.opened === undefined) {
      throw new Error("There is no database yet.");
    }

    return state.opened;
  };

  const run = async (...statements: string[]) => {
    for (const statement of statements) {
      await open().run(statement);
    }
  };

  beforeAll(async () => {
    state.opened = await openDatabase(name);
  });

  afterAll(async () => {
    await state.opened?.stop();
  });

  test.each([
    ["to another prefix", "usr mbr", { prefix: "mbr", was: ["usr"] }],
    ["from hex", "usr usr", { prefix: "usr", was: [hex("usr")] }],
    ["to hex", "usr usr", { ...hex("usr"), was: ["usr"] }],
    ["in hex", "usr mbr", { ...hex("mbr"), was: [hex("usr")] }],
    [
      "from both at once",
      "usr mbr",
      { prefix: "mbr", was: ["usr", hex("usr")] },
    ],
  ])("the SQL says the same as `parse` %s", async (_, words, declared) => {
    const declaredIds = mint({ kinds: { user: declared } });

    const texts = Array.from(
      new Set([
        ...listNeighbours(short.user.make(1)),
        ...listNeighbours(long.user.make(1)),
        ...fc.sample(anyText, { numRuns: 1500, seed: 7 }),
      ]),
    );

    await run(
      "DROP TABLE IF EXISTS found",
      "CREATE TABLE found (spot text, id text)",
    );

    for (let from = 0; from < texts.length; from += 200) {
      const rows = texts
        .slice(from, from + 200)
        .map((text, index) => [`${from + index}`, text]);

      await run(writeAll("found", rows));
    }

    const sql = await move(
      `${words} --column found.id --database ${name}`,
      declaredIds,
    );

    await run(sql, sql);

    const wanted = texts.map((text, index) => {
      const parsed = declaredIds.user.parse(text);

      return {
        spot: `${index}`,
        id: parsed.status === "ok" ? parsed.id : text,
      };
    });

    const rows = await open().read("SELECT spot, id FROM found");

    expect(
      rows.toSorted(
        (one, other) => Number(one["spot"]) - Number(other["spot"]),
      ),
    ).toEqual(wanted);
    // Otherwise nothing was tested.
    expect(
      wanted.filter(({ id }, at) => id !== texts[at]).length,
    ).toBeGreaterThan(200);
  });

  describe("with foreign keys", () => {
    const create = async (rule = "") => {
      await run(
        "DROP TABLE IF EXISTS files",
        "DROP TABLE IF EXISTS folders",
        "DROP TABLE IF EXISTS users",
        "CREATE TABLE users (id text PRIMARY KEY, name text)",
        `CREATE TABLE folders (id text PRIMARY KEY, owner text REFERENCES users ${rule}, parent text REFERENCES folders (id))`,
        `CREATE TABLE files (id text PRIMARY KEY, "made_""by" text NOT NULL REFERENCES users (id) ON DELETE CASCADE)`,
        writeAll(
          "users",
          ROWS.map((row) => [short.user.make(row), "usr_ is a name"]),
        ),
        writeAll(
          "folders",
          ROWS.map((row) => [
            `fol_${row}`,
            short.user.make(row),
            row === 0 ? null : `fol_${row - 1}`,
          ]),
        ),
        writeAll(
          "files",
          ROWS.map((row) => [`fil_${row}`, short.user.make(row)]),
        ),
      );
    };

    const readLinks = async () => {
      const [row] = await open().read(`
        SELECT count(*) AS linked, sum(CASE WHEN users.id LIKE 'mbr%' THEN 1 ELSE 0 END) AS moved
        FROM users
        JOIN folders ON folders.owner = users.id
        JOIN files ON files."made_""by" = users.id
        WHERE users.name = 'usr_ is a name'
      `);

      return { linked: Number(row?.["linked"]), moved: Number(row?.["moved"]) };
    };

    const BEFORE = { linked: ROWS.length, moved: 0 };
    const BEHIND = { linked: ROWS.length, moved: ROWS.length };

    const FILES = `--column files.made_"by`;
    const FOLDERS = "--column folders.owner";
    const USERS = "--column users.id";

    const write = (...columns: string[]) =>
      move(`usr mbr --database ${name} ${columns.join(" ")}`);

    test("every link holds, and a second time changes nothing", async () => {
      await create();

      const sql = await write(FOLDERS, FILES, USERS);

      await run(sql);

      expect(await readLinks()).toEqual(BEHIND);

      await run(sql);

      expect(await readLinks()).toEqual(BEHIND);
    });

    test.each([
      ["", [USERS, FILES, FOLDERS]],
      ["ON UPDATE CASCADE", [USERS, FILES, FOLDERS]],
      ["ON UPDATE CASCADE", [FOLDERS, FILES, USERS]],
      ["ON UPDATE RESTRICT", [FOLDERS, FILES, USERS]],
      ["ON UPDATE SET NULL", [FOLDERS, FILES, USERS]],
      ["ON UPDATE SET DEFAULT", [FOLDERS, FILES, USERS]],
    ])("%s is no danger in the order %j", async (rule, columns) => {
      await create(rule);
      await run(await write(...columns));

      expect(await readLinks()).toEqual(BEHIND);
    });

    test("a column with two names is one column, and stands where it stood first", async () => {
      await create("ON UPDATE SET NULL");

      const again =
        name === "postgres"
          ? "--column public.folders.owner"
          : "--column Folders.OWNER";

      await run(await write(FOLDERS, FILES, USERS, again));

      expect(await readLinks()).toEqual(BEHIND);
    });

    test.each([
      ["a column that points there is forgotten", "", [FILES, USERS]],
      ["it would lose its link", "ON UPDATE SET NULL", [FILES, USERS]],
      ["it would follow by itself", "ON UPDATE CASCADE", [FILES, USERS]],
      ["the other end is forgotten", "", [FOLDERS]],
      ["the order loses links", "ON UPDATE SET NULL", [USERS, FILES, FOLDERS]],
      ["the order is refused", "ON UPDATE RESTRICT", [USERS, FILES, FOLDERS]],
    ])("nothing moves when %s", async (_, rule, columns) => {
      await create(rule);

      await expect(run(await write(...columns))).rejects.toThrow(
        "Mint: folders.owner points to users.id. Both have to move, and folders.owner first.",
      );

      expect(await readLinks()).toEqual(BEFORE);
    });

    test("a key of two columns moves where only one of them holds the id", async () => {
      await run(
        "DROP TABLE IF EXISTS seats",
        "DROP TABLE IF EXISTS members",
        "CREATE TABLE members (team text, person text, PRIMARY KEY (team, person))",
        "CREATE TABLE seats (id text, team text, person text, FOREIGN KEY (team, person) REFERENCES members)",
        writeAll("members", [["usr_ is a team", short.user.make(1)]]),
        writeAll("seats", [["1", "usr_ is a team", short.user.make(1)]]),
      );

      await run(await write("--column seats.person --column members.person"));

      const moved = short.user.make(1).replace("usr", "mbr");

      expect(
        await open().read(
          "SELECT count(*) AS amount FROM seats JOIN members ON seats.person = members.person",
        ),
      ).toHaveLength(1);
      expect(await open().read("SELECT person FROM seats")).toMatchObject([
        { person: moved },
      ]);
    });
  });
});

test("SQLite knows a column however it is written", async () => {
  const { run, read, stop } = await openDatabase("sqlite");
  const user = short.user.make(1);

  try {
    await run(`
      CREATE TABLE users (id text PRIMARY KEY);
      CREATE TABLE folders (owner text REFERENCES Users (ID) ON UPDATE SET NULL);
      INSERT INTO users VALUES ('${user}');
      INSERT INTO folders VALUES ('${user}');
    `);

    const start = "usr mbr --database sqlite --column";

    await expect(run(await move(`${start} USERS.id`))).rejects.toThrow(
      "Mint: folders.owner points to Users.ID.",
    );
    await run(await move(`${start} Folders.OWNER --column users.id`));

    expect(await read("SELECT owner FROM folders")).toEqual([
      { owner: user.replace("usr", "mbr") },
    ]);
  } finally {
    await stop();
  }
});

test("Postgres moves the IDs in a list, and leaves everything beside them", async () => {
  const { run, read, stop } = await openDatabase("postgres");

  const groups = pgTable("groups", {
    one: column(ids.user).array(),
    packed: column(ids.user, { as: "uuid" }).array(),
  });

  const [ada = "", bob = "", eve = ""] = ROWS.map((row) =>
    short.user.make(row),
  );

  try {
    await run("CREATE TABLE groups (spot int, one text[], packed uuid[])");
    await run(`
      INSERT INTO groups VALUES
        (1, ARRAY['${ada}', 'usr_ is a name', NULL, '${long.user.make(1)}', '${ada}']),
        (2, ARRAY['usr_1']),
        (3, ARRAY[]::text[]),
        (4, NULL),
        (5, ARRAY[ARRAY['${bob}'], ARRAY['${eve}']])
    `);

    const { out, err } = await type(
      "rename usr mbr --schema tables.ts --column groups.one[]",
      { modules: { "ids.ts": { ids }, "tables.ts": { groups } } },
    );

    expect(err).toBe("");
    expect(out).toContain("-- In groups.one[].\n");
    expect(out).toContain("-- groups.packed[] keeps the UUID");

    await run(out);
    await run(out);

    expect(await read("SELECT one FROM groups ORDER BY spot")).toEqual([
      {
        one: [
          ids.user.parse(ada),
          "usr_ is a name",
          null,
          ids.user.parse(long.user.make(1)),
          ids.user.parse(ada),
        ].map((one) => {
          if (typeof one === "object" && one?.status === "ok") {
            return one.id;
          }

          return one;
        }),
      },
      { one: ["usr_1"] },
      { one: [] },
      { one: null },
      // A list in a list is something else, and it keeps its shape.
      { one: [[bob], [eve]] },
    ]);
  } finally {
    await stop();
  }
});

test("Postgres has its foreign keys back as they were, also in a schema and with parts", async () => {
  const { run, read, stop } = await openDatabase("postgres");

  const readKeys = () =>
    read(`
      SELECT conname, condeferrable, condeferred, convalidated, pg_get_constraintdef(oid) AS words
      FROM pg_constraint WHERE contype = 'f' ORDER BY conname, oid
    `);

  try {
    await run(`
      CREATE SCHEMA "my app";
      CREATE TABLE "my app".users (id text PRIMARY KEY);
      CREATE TABLE parts (id text REFERENCES "my app".users, part int) PARTITION BY LIST (part);
      CREATE TABLE parts_1 PARTITION OF parts FOR VALUES IN (1);
      CREATE TABLE parts_2 PARTITION OF parts FOR VALUES IN (2);
      CREATE TABLE plain (id text CONSTRAINT "Odd ""name" REFERENCES "my app".users);
      CREATE TABLE waits (id text REFERENCES "my app".users DEFERRABLE);
      CREATE TABLE late (id text REFERENCES "my app".users DEFERRABLE INITIALLY DEFERRED);
    `);
    await run(
      writeAll(
        '"my app".users',
        ROWS.map((row) => [short.user.make(row)]),
      ),
    );

    const tables = ["parts", "plain", "waits", "late"];

    for (const table of tables) {
      await run(
        `INSERT INTO ${table} SELECT id${table === "parts" ? ", 1 + length(id) % 2" : ""} FROM "my app".users`,
      );
    }

    const before = await readKeys();
    const app = pgSchema("my app");

    const schema = {
      users: app.table("users", { id: key(ids.user) }),
      ...Object.fromEntries(
        tables.map((table) => [
          table,
          pgTable(table, { id: column(ids.user) }),
        ]),
      ),
    };

    const { out, err } = await type("rename usr mbr --schema tables.ts", {
      modules: { "ids.ts": { ids }, "tables.ts": schema },
    });

    expect(err).toBe("");

    await run(out);

    expect(await readKeys()).toEqual(before);

    for (const table of [...tables, '"my app".users']) {
      expect(
        await read(`SELECT DISTINCT left(id, 4) AS start FROM ${table}`),
      ).toEqual([{ start: "mbr_" }]);
    }
  } finally {
    await stop();
  }
});

describe("Postgres", () => {
  const user = short.user.make(1);
  const moved = user.replace("usr", "mbr");

  test("moves nothing when some of the rows are hidden from who runs it", async () => {
    const { run, read, stop } = await openDatabase("postgres");

    try {
      await run(`
        CREATE TABLE files (owner text, tenant int);
        INSERT INTO files VALUES ('${user}', 1), ('${user}', 2);
        ALTER TABLE files ENABLE ROW LEVEL SECURITY;
        CREATE POLICY mine ON files USING (tenant = 1);
        CREATE ROLE app;
        GRANT ALL ON files TO app;
      `);

      const sql = await move(
        "usr mbr --database postgres --column files.owner",
      );

      await run("SET ROLE app");
      await expect(run(sql)).rejects.toThrow("row-level security");
      await run("RESET ROLE");

      expect(await read("SELECT DISTINCT owner FROM files")).toEqual([
        { owner: user },
      ]);

      await run(sql);

      expect(await read("SELECT DISTINCT owner FROM files")).toEqual([
        { owner: moved },
      ]);
    } finally {
      await stop();
    }
  });

  describe("as a migration of drizzle-kit, which is split at its own line", () => {
    // Some drivers run the first statement of each part, and say nothing about the rest.
    const migrate = (database: DatabaseSync, sql: string) => {
      database.exec("BEGIN");

      try {
        for (const part of sql.split("--> statement-breakpoint")) {
          database.prepare(part).all();
        }

        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");

        throw error;
      }
    };

    const create = (rule: string) => {
      const database = new DatabaseSync(":memory:");

      database.exec(`
        CREATE TABLE users (id text PRIMARY KEY);
        CREATE TABLE files (owner text REFERENCES users ${rule});
        INSERT INTO users VALUES ('${user}');
        INSERT INTO files VALUES ('${user}');
      `);

      return database;
    };

    const readOwners = (database: DatabaseSync) =>
      database
        .prepare("SELECT owner, users.id FROM files LEFT JOIN users")
        .all()
        .map((row) => ({ ...row }));

    test("it moves every column", async () => {
      const database = create("");

      migrate(
        database,
        await move(
          "usr mbr --database d1 --column files.owner --column users.id",
        ),
      );

      expect(readOwners(database)).toEqual([{ owner: moved, id: moved }]);
    });

    test("it stops where a link would be lost", async () => {
      const database = create("ON UPDATE SET NULL");
      const sql = await move("usr mbr --database d1 --column users.id");

      expect(() => {
        migrate(database, sql);
      }).toThrow("Both have to move");

      expect(readOwners(database)).toEqual([{ owner: user, id: user }]);
    });
  });

  test.each(["part", "people"])(
    "moves nothing in %s, because that is no table of its own",
    async (name) => {
      const { run, read, stop } = await openDatabase("postgres");

      try {
        await run(`
          CREATE TABLE users (id text PRIMARY KEY) PARTITION BY HASH (id);
          CREATE TABLE part PARTITION OF users FOR VALUES WITH (MODULUS 1, REMAINDER 0);
          CREATE VIEW people AS SELECT id FROM users;
          CREATE TABLE files (owner text REFERENCES users ON UPDATE SET NULL);
          INSERT INTO users VALUES ('${user}');
          INSERT INTO files VALUES ('${user}');
        `);

        await expect(
          run(await move(`usr mbr --database postgres --column ${name}.id`)),
        ).rejects.toThrow(
          `Mint: ${name} is a view or a part of another table. Name the table itself.`,
        );

        expect(await read("SELECT owner FROM files")).toEqual([
          { owner: user },
        ]);
      } finally {
        await stop();
      }
    },
  );

  test("moves beside a foreign key of another table that has the same name", async () => {
    const { run, read, stop } = await openDatabase("postgres");

    try {
      await run(`
        CREATE TABLE users (id text PRIMARY KEY);
        CREATE TABLE teams (id int PRIMARY KEY);
        CREATE TABLE files (owner text CONSTRAINT fk_owner REFERENCES users);
        CREATE TABLE rooms (owner int CONSTRAINT fk_owner REFERENCES teams);
        INSERT INTO users VALUES ('${user}');
        INSERT INTO files VALUES ('${user}');
      `);
      await run(
        await move(
          "usr mbr --database postgres --column files.owner --column users.id",
        ),
      );

      expect(await read("SELECT owner FROM files")).toEqual([{ owner: moved }]);
    } finally {
      await stop();
    }
  });

  test("leaves the foreign keys of others alone, also in the same transaction", async () => {
    const { run, read, stop } = await openDatabase("postgres");

    try {
      await run(`
        CREATE TABLE pairs (id int PRIMARY KEY, other int REFERENCES pairs DEFERRABLE INITIALLY DEFERRED);
        CREATE TABLE users (id text PRIMARY KEY);
        CREATE TABLE files (owner text REFERENCES users DEFERRABLE INITIALLY DEFERRED);
        INSERT INTO users VALUES ('${user}');
        INSERT INTO files VALUES ('${user}');
      `);
      await run("BEGIN");
      await run(
        await move(
          "usr mbr --database postgres --column files.owner --column users.id",
        ),
      );
      // Each of them waits for a row that is not there yet.
      await run("INSERT INTO pairs VALUES (1, 2)");
      await run("INSERT INTO pairs VALUES (2, 1)");
      await run("INSERT INTO files VALUES ('mbr_1')");
      await run("INSERT INTO users VALUES ('mbr_1')");
      await run("COMMIT");

      expect(await read("SELECT owner FROM files ORDER BY owner")).toEqual([
        { owner: moved },
        { owner: "mbr_1" },
      ]);
    } finally {
      await stop();
    }
  });

  test("lets nobody write into the tables until it is done, also without a foreign key", async () => {
    const { run, read, stop } = await openDatabase("postgres");

    try {
      await run("CREATE TABLE files (owner text)");
      await run("BEGIN");
      await run(await move("usr mbr --database postgres --column files.owner"));

      expect(
        await read(
          "SELECT mode FROM pg_locks WHERE relation = 'files'::regclass AND mode = 'AccessExclusiveLock'",
        ),
      ).toHaveLength(1);
      // Whatever comes behind it in the same transaction is as it was.
      expect(await read("SHOW row_security")).toEqual([{ row_security: "on" }]);

      await run("COMMIT");
    } finally {
      await stop();
    }
  });
});
