import type { AnyKind, Id } from "@priemskiyyy/mint";
import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import { attack, fuzz, listWrong } from "@priemskiyyy/mint/testing";
import { zod } from "src/index";
import type { ZodId } from "src/index";
import { smuggle } from "src/smuggle.fixture";
import { describe, expect, expectTypeOf, test } from "vitest";
import { z } from "zod";

const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr", hex("usr")] },
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const owner = ids.either("user", "customer");
const old = "usr_01h2xcejqtf2nbrexx3vqjhp41";
const renamed = "mbr_01h2xcejqtf2nbrexx3vqjhp41";

const Row = z.object({
  folder: zod(ids.folder),
  user: zod(ids.user).optional(),
  owner: zod(owner),
  invoice: zod(ids.invoice),
});

test("reads and writes a whole object", () => {
  const folder = ids.folder.create();

  const row = Row.parse({
    folder,
    user: old,
    owner: "cus_Nf12",
    invoice: "42",
  });

  expectTypeOf(row.folder).toEqualTypeOf<Id<"folder">>();
  expectTypeOf(row.owner).toEqualTypeOf<Id<"customer"> | Id<"user">>();
  expectTypeOf(row.invoice).toEqualTypeOf<Id<"invoice", number>>();
  expectTypeOf<z.input<typeof Row>["folder"]>().toEqualTypeOf<string>();
  expectTypeOf<z.input<typeof Row>["invoice"]>().toEqualTypeOf<
    number | string
  >();

  const good = { folder, user: renamed, owner: "cus_Nf12", invoice: 42 };

  expect(row).toEqual(good);
  expect(z.encode(Row, row)).toEqual(good);
});

test("keys of an object keep their kind", () => {
  const Names = z.record(zod(ids.user), z.string());
  const id = ids.user.create();

  expect(Names.parse({ [id]: "Ada" })).toEqual({ [id]: "Ada" });
  expect(Names.parse({ [old]: "Ada" })).toEqual({ [renamed]: "Ada" });
  expect(Names.safeParse({ [ids.folder.create()]: "Ada" }).success).toBe(false);
});

test("writes only an ID of its kind, in its spelling of today", () => {
  const canWrite = (kind: AnyKind, value: unknown) =>
    z.safeEncode(z.object({ id: zod(kind) }), smuggle({ id: value })).success;

  expect(canWrite(ids.user, ids.user.create())).toBe(true);
  expect(canWrite(ids.user, old)).toBe(false);
  expect(canWrite(ids.user, ids.folder.create())).toBe(false);
  expect(canWrite(ids.invoice, 42)).toBe(true);
  expect(canWrite(ids.invoice, -0)).toBe(false);
});

test("says what is wrong in the words of Mint", () => {
  const read = (kind: AnyKind, value: unknown) =>
    zod(kind)
      .safeParse(value)
      .error?.issues.map(({ message }) => message);

  expect(read(ids.folder, ids.user.create())).toEqual([
    "This is an ID of something else, and not of folder",
  ]);
  expect(read(ids.folder, "fol_1")).toEqual(["This ID of folder is broken"]);
  expect(read(ids.folder, 1)).toEqual(["An ID of folder is a text"]);
  expect(read(ids.invoice, "042")).toEqual([
    "An ID of invoice is a whole number",
  ]);
  expect(read(ids.invoice, -1)).toEqual(["This ID of invoice is broken"]);
  expect(read(owner, ids.folder.create())).toEqual([
    "This is an ID of something else, and not of user or customer",
  ]);
});

test("says in JSON Schema what the kind says", () => {
  const options = { target: "draft-2020-12" };

  for (const kind of [ids.folder, ids.user, ids.device, ids.customer]) {
    expect(z.toJSONSchema(zod(kind), { io: "input" })).toMatchObject(
      kind["~standard"].jsonSchema.input(options),
    );
    expect(z.toJSONSchema(zod(kind), { io: "output" })).toMatchObject(
      kind["~standard"].jsonSchema.output(options),
    );
  }

  expect(z.toJSONSchema(zod(ids.invoice), { io: "output" })).toMatchObject(
    ids.invoice["~standard"].jsonSchema.output(options),
  );
  expect(z.toJSONSchema(zod(ids.invoice), { io: "input" })).toMatchObject({
    anyOf: [{ type: "integer", minimum: 0 }, { type: "string" }],
  });
});

describe("the same verdict as `parse`", () => {
  const good = [
    ids.folder.create(),
    ids.user.create(),
    ids.device.create(),
    old,
    "cus_Nf12",
    42,
    "42",
    0,
    Number.MAX_SAFE_INTEGER,
    `${Number.MAX_SAFE_INTEGER}`,
  ];

  const values = [
    ...good,
    ...listWrong({ ids, kind: "folder" }).map(({ value }) => value),
    ...listWrong({ ids, kind: "user" }).map(({ value }) => value),
    ...listWrong({ ids, kind: "device" }).map(({ value }) => value),
    -0,
    -1,
    0.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    2 ** 53,
    `${2 ** 53}`,
    "-0",
    "042",
    "1e3",
  ];

  const kinds = { ...ids, owner };

  test.each([
    "folder",
    "user",
    "device",
    "customer",
    "invoice",
    "owner",
  ] satisfies (keyof typeof kinds)[])("of %s", (name) => {
    const kind: AnyKind = kinds[name];
    const schema: ZodId<AnyKind> = zod(kind);

    const expected = values.map((value) => {
      const parsed = kind.parse(value);

      if (parsed.status === "invalid") {
        return ["invalid"];
      }

      return ["ok", parsed.id];
    });

    const read = values.map((value) => {
      const { success, data } = schema.safeParse(value);

      if (!success) {
        return ["invalid"];
      }

      return ["ok", data];
    });

    // Good ones and wrong ones, or this test says nothing.
    expect(new Set(expected.map(([status]) => status)).size).toBe(2);
    expect(read).toEqual(expected);
  });

  test("and what `attack` and `fuzz` think of", async () => {
    const takes = (value: unknown) => zod(ids.folder).safeParse(value).success;

    expect(await attack({ ids, kind: "folder", takes })).toEqual([]);
    expect(await fuzz({ ids, kind: "folder", runs: 3000, takes })).toEqual([]);
  });
});
