import type { Id } from "@priemskiyyy/mint";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { getTableConfig, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { startD1 } from "mint-databases/d1";
import { ids } from "src/ids.fixture";
import { listTypes } from "src/listTypes.fixture";
import { shuffle } from "src/shuffle.fixture";
import { column, key } from "src/sqlite";
import { writeTable } from "src/writeTable.fixture";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  expectTypeOf,
  test,
} from "vitest";

const folders = sqliteTable("folders", {
  id: key(ids.folder),
  parent: column(ids.folder, { name: "parent_id" }),
  owner: column(ids.either("user", "customer")),
  invoice: column(ids.invoice),
  device: column(ids.device),
  note: column(ids.note),
  name: text(),
});

const devices = sqliteTable("devices", { id: key(ids.device), name: text() });
const customers = sqliteTable("customers", { id: key(ids.customer) });

const invoices = sqliteTable("invoices", {
  id: key(ids.invoice),
  name: text(),
});

// Not the type of Drizzle, which is `any` without the types of Cloudflare.
const state: Partial<Awaited<ReturnType<typeof startD1>>> = {};

const open = () => {
  if (state.database === undefined) {
    throw new Error("There is no database yet.");
  }

  return drizzle(state.database);
};

const create = async (table: SQLiteTable) => {
  await open().run(sql.raw(writeTable(getTableConfig(table))));
};

beforeAll(async () => {
  Object.assign(state, await startD1());

  for (const table of [folders, devices, customers, invoices]) {
    await create(table);
  }
});

afterAll(async () => {
  await state.stop?.();
});

test("each form has the type of SQLite that fits it", () => {
  expect(listTypes(getTableConfig(folders))).toEqual({
    id: "text",
    parent_id: "text",
    owner: "text",
    invoice: "integer",
    device: "text",
    note: "text",
    name: "text",
  });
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

  test("of a bare UUID, and of a number that the database counts", async () => {
    const db = open();

    const [device] = await db
      .insert(devices)
      .values({ name: "phone" })
      .returning();

    const [first] = await db
      .insert(invoices)
      .values({ name: "one" })
      .returning();

    await db.delete(invoices);

    const [second] = await db
      .insert(invoices)
      .values({ name: "two" })
      .returning();

    expect(ids.device.is(device?.id)).toBe(true);
    // The number of a deleted row belongs to it for ever.
    expect([first?.id, second?.id]).toEqual([1, 2]);
    expectTypeOf(first?.id).toEqualTypeOf<Id<"invoice", number> | undefined>();
  });

  test("of somebody else has to bring its ID", async () => {
    const customer = ids.customer.parse("cus_Nf12");

    if (customer.status === "invalid") {
      throw new Error("This is a good one.");
    }

    await open().insert(customers).values({ id: customer.id });

    expect(
      await open()
        .select()
        .from(customers)
        .where(eq(customers.id, customer.id)),
    ).toEqual([{ id: "cus_Nf12" }]);
  });
});

describe("law 3 in the database", () => {
  test("IDs sort by when they were made", async () => {
    const db = open();
    const made = Array.from({ length: 1000 }, () => ids.folder.create());

    await db.delete(folders);

    // D1 takes at most 100 values in one question.
    const list = shuffle(made);

    for (let at = 0; at < list.length; at += 10) {
      await db
        .insert(folders)
        .values(list.slice(at, at + 10).map((id) => ({ id })));
    }

    const rows = await db
      .select({ id: folders.id })
      .from(folders)
      .orderBy(folders.id);

    expect(list).not.toEqual(made);
    expect(rows.map(({ id }) => id)).toEqual(made);
  });

  test("`since` asks for a time, without a column for it", async () => {
    const db = open();
    const [monday, tuesday] = [new Date("2027-01-11"), new Date("2027-01-12")];

    const [first, after] = [
      ids.folder.since(monday),
      ids.folder.since(tuesday),
    ];

    await db.delete(folders);
    await db.insert(folders).values([{ id: after }, { id: first }]);

    expect(
      await db
        .select({ id: folders.id })
        .from(folders)
        .where(and(gte(folders.id, first), lt(folders.id, after))),
    ).toEqual([{ id: first }]);
  });
});
