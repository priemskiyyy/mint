import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import type { Declarations } from "@priemskiyyy/mint";
import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import { describe, expect, test } from "vitest";

const LOCK = "mint.lock.json";

/** What `check` says of these kinds, after it saw the others. */
const change = async (
  before: Declarations,
  now: Declarations,
  line = "check",
) => {
  const first = await type("check", {
    modules: { "ids.ts": { ids: mint({ kinds: before }) } },
  });

  const lock = first.files.get(LOCK) ?? "";

  const { code, out, err, files } = await type(line, {
    modules: { "ids.ts": { ids: mint({ kinds: now }) } },
    files: { [LOCK]: lock },
  });

  return { code, said: out + err, isChanged: files.get(LOCK) !== lock };
};

test("the first time, it writes down every look, and then nothing more", async () => {
  const modules = { "src/ids.ts": { ids } };
  const first = await type("check", { modules });
  const lock = first.files.get(LOCK) ?? "";

  expect(first).toMatchObject({
    code: 0,
    out: "Wrote the 6 kinds of src/ids.ts into mint.lock.json, so commit it. There was none to compare them with: a prefix that got lost before today has to go into `was` by hand.",
  });
  expect(JSON.parse(lock)).toEqual({
    kinds: {
      customer: [{ form: "foreign", prefix: "cus_" }],
      device: [{ form: "uuid", prefix: "" }],
      folder: [{ form: "typeid", prefix: "fol" }],
      invoice: [{ form: "number", prefix: "" }],
      note: [{ form: "hex", prefix: "note" }],
      user: [
        { form: "typeid", prefix: "mbr" },
        { form: "typeid", prefix: "usr" },
      ],
    },
  });

  // In one line, as Prettier or a merge may leave it.
  const files = { [LOCK]: JSON.stringify(JSON.parse(lock)) };
  const second = await type("check --frozen", { modules, files });

  expect(second).toMatchObject({
    code: 0,
    out: "Compared 6 kinds of src/ids.ts with mint.lock.json.\n\nNo problem was found.",
  });
  expect(second.files.get(LOCK)).toBe(files[LOCK]);
});

describe("fine is", () => {
  test.each<[string, Declarations, Declarations]>([
    ["a new kind", { folder: "fol" }, { folder: "fol", user: "usr" }],
    [
      "another prefix, when `was` has the old one",
      { user: "usr" },
      { user: { prefix: "mbr", was: ["usr"] } },
    ],
    [
      "another form, when `was` has the old one",
      { user: hex("usr") },
      { user: { prefix: "usr", was: [hex("usr")] } },
    ],
    ["another name", { user: "usr" }, { member: "usr" }],
    ["another name for a number", { post: number() }, { page: number() }],
    [
      "another name for a number, beside a new one",
      { post: number() },
      { page: number(), sheet: number() },
    ],
    [
      "another name, and all of its old prefixes come along",
      { user: { prefix: "mbr", was: ["usr"] } },
      { member: { prefix: "mbr", was: ["usr"] } },
    ],
  ])("%s, and the lock knows it from then on", async (_, before, now) => {
    expect(await change(before, now)).toMatchObject({
      code: 0,
      isChanged: true,
    });
  });
});

describe("an error is", () => {
  test.each<[string, Declarations, Declarations, string]>([
    [
      "a prefix that is gone",
      { user: "usr" },
      { user: "mbr" },
      'user was written as "usr_" and 26 signs, and nothing reads that now.',
    ],
    [
      "a form that is gone",
      { user: hex("usr") },
      { user: "usr" },
      'user was written as "usr_" and 32 hex signs, and nothing reads that now.',
    ],
    [
      "a kind that is gone",
      { user: "usr", customer: foreign("cus_") },
      { user: "usr" },
      'customer was written as "cus_" and what somebody else puts behind it, and nothing',
    ],
    [
      "a `was` that is gone",
      { user: { prefix: "mbr", was: ["usr"] } },
      { user: "mbr" },
      'user was written as "usr_" and 26 signs, and nothing reads that now.',
    ],
    [
      "a kind without a prefix that is gone, though another one looks the same",
      { post: number(), page: number() },
      { page: number() },
      "post was written as a number, and nothing reads that now.",
    ],
    [
      "two kinds that take each other's prefix",
      { user: "usr", team: "tea" },
      { user: "tea", team: "usr" },
      'user was written as "usr_" and 26 signs, and now that is team, while there still is a user.',
    ],
    [
      "a kind that becomes two",
      { user: { prefix: "mbr", was: ["usr"] } },
      { member: "mbr", guest: "usr" },
      'user was written as "usr_" and 26 signs, and now that is guest, while others of them are member.',
    ],
    [
      "a bare UUID that becomes a number",
      { device: uuid() },
      { device: number() },
      "device was written as a bare UUID, and nothing reads that now. Rows with it still exist, and `was` cannot name it. So leave the kind as it is, and give the new form to another one.",
    ],
  ])("%s, and the lock stays as it was", async (_, before, now, wanted) => {
    const { code, said, isChanged } = await change(before, now);

    expect(code).toBe(1);
    expect(said).toContain(wanted);
    expect(isChanged).toBe(false);
  });

  test("a new kind in a CI, because nobody commits what it writes", async () => {
    const { said, ...rest } = await change(
      { folder: "fol" },
      { folder: "fol", user: "usr" },
      "check --frozen",
    );

    expect(rest).toEqual({ code: 1, isChanged: false });
    expect(said).toContain("does not know the kinds of today");

    const { code, out, files } = await type("check", {
      modules: { "ids.ts": { ids } },
      isCi: true,
    });

    expect(code).toBe(1);
    expect(out).toContain("There is no mint.lock.json to compare");
    expect(files.has(LOCK)).toBe(false);
  });
});

test.each([
  "<<<<<<< HEAD",
  "[]",
  "null",
  "{}",
  '{"kinds":{"user":[]}}',
  '{"kinds":{"user":"usr"}}',
  '{"kinds":{"user":[{"form":"toString","prefix":"usr"}]}}',
  '{"kinds":{"user":[{"form":"typeid"}]}}',
])("a broken lock is no empty one: %s", async (text) => {
  expect(
    await type("check", {
      modules: { "ids.ts": { ids } },
      files: { [LOCK]: text },
    }),
  ).toMatchObject({
    code: 2,
    err: "mint.lock.json cannot be read. Take it back from git, where it was right.",
  });
});
