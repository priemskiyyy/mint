import type { Id } from "@priemskiyyy/mint";
import { remint } from "@priemskiyyy/mint/tools";
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { getTableConfig, pgTable, text } from "drizzle-orm/pg-core";
import type { PgTable } from "drizzle-orm/pg-core";
import { startPostgres } from "mint-databases/postgres";
import { Pool } from "pg";
import { ids } from "src/ids.fixture";
import { listTypes } from "src/listTypes.fixture";
import { column, key } from "src/postgres";
import { shuffle } from "src/shuffle.fixture";
import { writeTable } from "src/writeTable.fixture";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  expectTypeOf,
  test,
} from "vitest";

const folders = pgTable("folders", {
  id: key(ids.folder),
  parent: column(ids.folder, { name: "parent_id" }),
  owner: column(ids.either("user", "customer")),
  invoice: column(ids.invoice),
  device: column(ids.device),
  note: column(ids.note),
  name: text(),
});

const packed = pgTable("packed", {
  id: key(ids.folder, { as: "uuid" }),
  user: column(ids.user, { as: "uuid", name: "user_id" }),
  note: column(ids.note, { as: "uuid" }),
});

const groups = pgTable("groups", {
  id: key(ids.folder),
  members: column(ids.user).array().notNull(),
  packed: column(ids.user, { as: "uuid" }).array(),
});

const devices = pgTable("devices", { id: key(ids.device), name: text() });
const customers = pgTable("customers", { id: key(ids.customer) });
const invoices = pgTable("invoices", { id: key(ids.invoice), name: text() });

const state: { stop: () => void; pool?: Pool } = { stop: () => {} };

const open = () => {
  if (state.pool === undefined) {
    throw new Error("There is no database yet.");
  }

  return drizzle({ client: state.pool });
};

const create = async (table: PgTable) => {
  await open().execute(sql.raw(writeTable(getTableConfig(table))));
};

beforeAll(async () => {
  const { url, stop } = startPostgres();

  state.stop = stop;
  state.pool = new Pool({ connectionString: url });

  for (const table of [folders, packed, groups, devices, customers, invoices]) {
    await create(table);
  }
});

afterAll(async () => {
  await state.pool?.end();
  state.stop();
});

const types = (table: PgTable) => listTypes(getTableConfig(table));

test("each form has the type of Postgres that fits it", () => {
  expect(types(folders)).toEqual({
    id: "text",
    parent_id: "text",
    owner: "text",
    invoice: "bigint",
    device: "uuid",
    note: "text",
    name: "text",
  });
  expect(types(packed)).toEqual({ id: "uuid", user_id: "uuid", note: "uuid" });
  expect(types(devices).id).toBe("uuid");
  expect(types(customers).id).toBe("text");
  expect(types(invoices).id).toBe("bigint");
});

describe("a row", () => {
  test("comes back as it went in, and its key was made on the way", async () => {
    const invoice = ids.invoice.parse(Number.MAX_SAFE_INTEGER);

    if (invoice.status === "invalid") {
      throw new Error("The largest number is a good one.");
    }

    const row = {
      parent: ids.folder.create(),
      owner: ids.user.create(),
      invoice: invoice.id,
      device: ids.device.create(),
      note: ids.note.create(),
      name: "Trips",
    };

    const [made] = await open().insert(folders).values(row).returning();

    expectTypeOf(made?.id).toEqualTypeOf<Id<"folder"> | undefined>();
    expect(made).toEqual({ id: made?.id, ...row });
    expect(ids.folder.is(made?.id)).toBe(true);
  });

  test("has room for many IDs in one column", async () => {
    const members = [ids.user.create(), ids.user.create()];

    const [row] = await open()
      .insert(groups)
      .values({ members, packed: members })
      .returning();

    expectTypeOf(row?.members).toEqualTypeOf<Id<"user">[] | undefined>();
    expect(row).toMatchObject({ members, packed: members });
  });

  test("of a bare UUID, and of a number that the database counts", async () => {
    const [device] = await open()
      .insert(devices)
      .values({ name: "phone" })
      .returning();

    const [first] = await open()
      .insert(invoices)
      .values({ name: "one" })
      .returning();

    const [second] = await open()
      .insert(invoices)
      .values({ name: "two" })
      .returning();

    expect(ids.device.is(device?.id)).toBe(true);
    expect([first?.id, second?.id]).toEqual([1, 2]);
    expectTypeOf(first?.id).toEqualTypeOf<Id<"invoice", number> | undefined>();
  });

  test("of somebody else has to bring its ID", async () => {
    const customer = ids.customer.parse("cus_Nf12");

    if (customer.status === "invalid") {
      throw new Error("This is a good one.");
    }

    await open().insert(customers).values({ id: customer.id });

    expect(await open().select().from(customers)).toEqual([{ id: "cus_Nf12" }]);
  });
});

describe.each([
  ["text", folders],
  ["uuid", packed],
])("law 3 in the database: IDs in a %s", (_, table) => {
  test("sort by when they were made, also as in English", async () => {
    const db = open();

    const made = Array.from({ length: 2000 }, () => ({
      id: ids.folder.create(),
    }));

    await db.delete(table);
    await db.insert(table).values(shuffle(made));

    expect(shuffle(made)).not.toEqual(made);
    expect(
      await db.select({ id: table.id }).from(table).orderBy(table.id),
    ).toEqual(made);
  });

  test("`since` asks for a time, without a column for it", async () => {
    const db = open();
    const [monday, tuesday] = [new Date("2027-01-11"), new Date("2027-01-12")];

    // The first or the last ID that a millisecond can have.
    const at = (moment: Date, end: string) => {
      const uuid = ids.folder.uuid(ids.folder.since(moment));
      const read = ids.folder.from(`${uuid.slice(0, -3)}${end}`);

      if (read.status === "invalid") {
        throw new Error("The end of a UUID is free.");
      }

      return { id: read.id };
    };

    const [before, first, last, after] = [
      at(new Date(monday.getTime() - 1), "fff"),
      at(monday, "000"),
      at(new Date(tuesday.getTime() - 1), "fff"),
      at(tuesday, "000"),
    ];

    await db.delete(table);
    await db.insert(table).values([after, last, before, first]);

    expect(
      await db
        .select({ id: table.id })
        .from(table)
        .where(
          and(
            gte(table.id, ids.folder.since(monday)),
            lt(table.id, ids.folder.since(tuesday)),
          ),
        )
        .orderBy(table.id),
    ).toEqual([first, last]);
  });
});

test("a language that sorts letters elsewhere needs a column that compares the signs", async () => {
  const db = open();
  const DAY = 86_400_000;
  let time = Date.UTC(2026, 0, 1);

  const { folder } = remint(ids, { now: () => (time += DAY) });
  const made = Array.from({ length: 2000 }, () => ({ id: folder.create() }));

  const isSorted = async () => {
    const rows = await db
      .select({ id: folders.id })
      .from(folders)
      .orderBy(folders.id);

    return rows.every(({ id }, at) => id === made[at]?.id);
  };

  const sortAs = (order: string) =>
    db.execute(
      sql.raw(
        `ALTER TABLE folders ALTER COLUMN id TYPE text COLLATE "${order}"`,
      ),
    );

  await db.delete(folders);
  await db.insert(folders).values(shuffle(made));

  try {
    for (const language of ["cs", "da", "et", "lt", "nb"]) {
      await sortAs(`${language}-x-icu`);
      expect(await isSorted(), language).toBe(false);
    }

    for (const language of ["de", "en", "es", "fr"]) {
      await sortAs(`${language}-x-icu`);
      expect(await isSorted(), language).toBe(true);
    }

    await sortAs("C");
    expect(await isSorted()).toBe(true);
  } finally {
    await sortAs("default");
  }
});

describe('`as: "uuid"`', () => {
  test("keeps 16 bytes, and gives the ID", async () => {
    const db = open();

    const [id, user, note] = [
      ids.folder.create(),
      ids.user.create(),
      ids.note.create(),
    ];

    await db.insert(packed).values({ id, user, note });

    // Not through Drizzle, which would turn it back.
    const answer = await state.pool?.query<{
      id: string;
      user_id: string;
      size: number;
    }>(
      "select id::text, user_id::text, pg_column_size(id) as size from packed where id = $1",
      [ids.folder.uuid(id)],
    );

    expect(answer?.rows).toEqual([
      { id: ids.folder.uuid(id), user_id: ids.user.uuid(user), size: 16 },
    ]);
    expect(
      await db
        .select()
        .from(packed)
        .where(inArray(packed.id, [id])),
    ).toEqual([{ id, user, note }]);
    expect(
      await db.select().from(packed).where(eq(packed.user, user)),
    ).toHaveLength(1);
  });

  test("goes into raw SQL and a prepared query as a UUID", async () => {
    const id = ids.folder.create();

    await open().insert(packed).values({ id });

    const prepared = open()
      .select()
      .from(packed)
      .where(eq(packed.id, sql.placeholder("id")))
      .prepare("find");

    expect(await prepared.execute({ id: ids.folder.uuid(id) })).toHaveLength(1);
    expect(
      await open()
        .select()
        .from(packed)
        .where(sql`${packed.id} = ${ids.folder.uuid(id)}`),
    ).toHaveLength(1);
  });

  test("a UUID of the database is no ID of ours, and says so", async () => {
    const db = open();

    await db.delete(packed);
    await db.execute(sql`insert into packed (id) values (gen_random_uuid())`);

    await expect(db.select().from(packed)).rejects.toThrow(
      "a row holds a UUID that is no ID of folder",
    );

    await db.delete(packed);
  });

  test("a kind that has no UUID hears so", () => {
    const forget: unknown[] = [ids.customer, { as: "uuid" }];

    expect(() => {
      Reflect.apply(column, undefined, forget);
    }).toThrow("only an ID that we make has a UUID");
  });
});
