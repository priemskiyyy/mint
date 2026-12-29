import { foreign, mint, number } from "@priemskiyyy/mint";
import { createTestMint } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import { expect, test } from "vitest";

const app = { modules: { "src/ids.ts": { ids } } };
const { folder, note } = createTestMint(ids, { seed: 1 });
const one = folder.make(1);
const old = one.replace("fol", "usr");

const scan = (text: string) =>
  type("scan app.log", { ...app, files: { "app.log": text } });

test("counts the IDs of each kind, and those in an old spelling", async () => {
  const text = [
    `GET /folders/${one}/notes?after=${note.make(1)} 200`,
    `{"user":"${old}","by":"${old}","customer":"cus_NffrFeUfNV2Hib"}`,
    // Names, and no IDs.
    "usr_name note_count my_fol_01h2xcejqtf2 fol_",
  ].join("\n");

  expect(await scan(text)).toMatchObject({
    code: 0,
    out: [
      "Read 3 lines.",
      "",
      "  folder    1 ID",
      "  note      1 ID",
      "  user      2 IDs, 2 in an old spelling",
      "  customer  1 ID",
      "",
      "No problem was found.",
    ].join("\n"),
  });
});

test("shows what was cut off, and in which line", async () => {
  expect(await scan(`fine\nuser ${old.slice(0, 20)}…`)).toMatchObject({
    code: 1,
    out: [
      "Read 2 lines.",
      "",
      "No ID with a prefix is in there.",
      "",
      "1 problem:",
      "",
      `  line 2: ${old.slice(0, 20)}`,
      "  Behind the prefix are 16 signs, and there have to be 26. It is cut off.",
    ].join("\n"),
  });
});

test("shows an ID in hex that nobody can read, because it is of another version", async () => {
  const random = "note_9f8b7c6d5e4f4a3b8c2d1e0f9a8b7c6d";

  const { code, out } = await scan(`${note.make(1)} ${random}`);

  expect(code).toBe(1);
  expect(out).toContain(
    `line 1: ${random}\n  The UUID in it is of version 4 and not 7`,
  );
});

test("does not show more than anybody reads", async () => {
  const { out } = await scan(`${one.slice(0, 20)} `.repeat(100));

  expect(out).toContain("21 problems:");
  expect(out).toContain("and 80 others like these");
});

test("finds what somebody else makes, whatever its prefix is", async () => {
  const theirs = mint({
    kinds: { page: number(), plan: foreign("plan+"), post: foreign("1") },
  });

  const { code, out } = await type("scan app.log --json", {
    modules: { "ids.ts": { ids: theirs } },
    files: { "app.log": "plan+gold plannsilver 1042 2042" },
  });

  expect(code).toBe(0);
  expect(JSON.parse(out)).toMatchObject({
    kinds: { plan: { all: 1, old: 0 }, post: { all: 1, old: 0 } },
  });
});

test("finds nothing where no kind has a prefix", async () => {
  const counted = mint({ kinds: { invoice: number() } });

  const { code, out } = await type("scan app.log", {
    modules: { "ids.ts": { ids: counted } },
    files: { "app.log": `${one} 0188bac74afa` },
  });

  expect(code).toBe(0);
  expect(out).toContain("No ID with a prefix is in there.");
});

test("needs a file", async () => {
  expect(await type("scan", app)).toMatchObject({
    code: 2,
    err: 'Which file? "-" is what comes in.',
  });
});
