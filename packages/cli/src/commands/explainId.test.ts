import { foreign, hex, mint } from "@priemskiyyy/mint";
import { createTestMint } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import { describe, expect, test } from "vitest";

const app = { modules: { "src/ids.ts": { ids } } };
const { folder, note } = createTestMint(ids, { seed: 1 });

const one = folder.make(1);
const uuid = ids.folder.uuid(one);
const tail = one.slice("fol_".length);
const digits = uuid.replaceAll("-", "");

const explain = async (
  text: string,
  given: Parameters<typeof type>[1] = app,
) => {
  const { code, out, err } = await type(`explain ${text} --json`, given);
  const answer: unknown = JSON.parse(out);

  expect(err).toBe("");

  return { code, answer };
};

test("an ID says what it is, for people", async () => {
  expect(await type(`explain ${one}`, app)).toMatchObject({
    code: 0,
    out: [
      one,
      "",
      "  kind  folder",
      `  made  ${ids.folder.at(one).toISOString()}`,
      `  uuid  ${uuid}`,
      "  form  a TypeID",
    ].join("\n"),
    err: "",
  });
});

describe("the kind", () => {
  test.each([
    [one, { kinds: ["folder"], form: "typeid", id: one, isOld: false }],
    [`usr_${tail}`, { kinds: ["user"], id: `mbr_${tail}`, isOld: true }],
    [note.make(1), { kinds: ["note"], form: "hex" }],
    ["cus_NffrFeUfNV2Hib", { kinds: ["customer"], made: null, uuid: null }],
    ["42", { kinds: ["invoice"], form: "number", id: 42 }],
    [
      uuid,
      {
        kinds: ["device"],
        made: ids.folder.at(one).toISOString(),
        same: [one, `mbr_${tail}`, `note_${digits}`],
      },
    ],
    [
      "9c5b94b1-35ad-49bb-b118-8e8fc24abf80",
      { kinds: ["device"], made: null, same: [] },
    ],
  ])("of %s is known", async (text, wanted) => {
    expect(await explain(text)).toMatchObject({
      code: 0,
      answer: { status: "ok", text, ...wanted },
    });
  });

  test("is open without your kinds, and the rest is still there", async () => {
    const cases: [string, object][] = [
      [one, { form: "typeid", kinds: [], uuid }],
      [note.make(1), { form: "hex", kinds: [] }],
      [uuid, { form: "uuid", kinds: [], uuid }],
      ["42", { form: "number", kinds: [], id: 42 }],
    ];

    for (const [text, wanted] of cases) {
      expect(await explain(text, {})).toMatchObject({ answer: wanted });
    }
  });
});

describe("what is wrong", () => {
  test.each([
    [`fol_${tail.slice(3)}`, "Behind the prefix are 23 signs"],
    [`fol_${tail}0`, "Something else hangs on it"],
    [`fol_${tail.toUpperCase()}`, "It has capitals"],
    [`fol_${tail.slice(0, 25)}u`, '"u" is in no ID'],
    [`fol_8${tail.slice(1)}`, "too large for a UUID"],
    [`fol_${tail.slice(0, 10)}8${tail.slice(11)}`, "of version 4 and not 7"],
    [`fol_${tail.slice(0, 13)}0${tail.slice(14)}`, "its variant is wrong"],
    [`fol_${"0".repeat(32)}`, "this kind is not written in hex"],
    [`note_${digits.slice(0, 28)}`, "are 28 signs, and there have to be 32"],
    [`note_${digits}0`, "are 33 signs, and there have to be 32"],
    [`note_${digits.slice(0, 31)}g`, '"g" is no hex sign'],
    [`note_${digits.slice(0, 12)}4${digits.slice(13)}`, "of version 4"],
    [`note_${digits.slice(0, 16)}0${digits.slice(17)}`, "its variant is wrong"],
    ["cus_", "Behind the prefix is nothing"],
    [`cus_${"a".repeat(256)}`, "are 256 signs, and there may be 255"],
    ["cus_\u00e4", "a sign that is not plain ASCII"],
    [`foo_${tail}`, 'None of your kinds begins with "foo_". Yours begin with'],
    ["hello", "This is no ID. It has no prefix, and is no UUID and no number."],
    ["007", "This is no number that an ID can be"],
    [uuid.toUpperCase(), "It has to be in small letters"],
    [`${one}\t`, "There is a blank or a new line in it"],
  ])("with %j is said", async (text, wanted) => {
    expect(await explain(text)).toMatchObject({
      code: 1,
      answer: {
        status: "invalid",
        problems: [expect.stringContaining(wanted)],
      },
    });
  });

  test("is said without your kinds, too", async () => {
    const cases = [
      [`fol_${tail.slice(3)}`, "It is cut off."],
      ["Fol_1", "This is no ID."],
    ];

    for (const [text = "", wanted = ""] of cases) {
      expect(await explain(text, {})).toMatchObject({
        code: 1,
        answer: { problems: [expect.stringContaining(wanted)] },
      });
    }
  });

  test("is no number when somebody else begins their IDs with a digit", async () => {
    const theirs = mint({ kinds: { order: foreign("1") } });

    expect(
      await explain("1234", { modules: { "ids.ts": { ids: theirs } } }),
    ).toMatchObject({ code: 0, answer: { kinds: ["order"], id: "1234" } });
  });

  test("goes by the length where a prefix has two forms", async () => {
    const both = mint({
      kinds: { folder: { prefix: "fol", was: [hex("fol")] } },
    });

    const given = { modules: { "ids.ts": { ids: both } } };

    expect(await explain(`fol_${digits.slice(0, 28)}`, given)).toMatchObject({
      answer: { problems: [expect.stringContaining("have to be 32")] },
    });
    expect(await explain(`fol_${tail.slice(0, 25)}`, given)).toMatchObject({
      answer: { problems: [expect.stringContaining("have to be 26")] },
    });
  });

  test("is a number where no kind is one", async () => {
    const words = mint({
      kinds: { folder: { prefix: "fol", was: [hex("fol")] }, team: "fol_team" },
    });

    const given = { modules: { "ids.ts": { ids: words } } };

    expect(await explain("42", given)).toMatchObject({
      answer: {
        problems: ["This is a number, and none of your kinds is one."],
      },
    });
    // The longer prefix, and not the one that it begins with.
    expect(await explain("fol_team_01", given)).toMatchObject({
      answer: { problems: [expect.stringContaining("prefix are 2 signs")] },
    });
    // Two forms of one prefix are one beginning.
    expect(await explain(`foo_${tail}`, given)).toMatchObject({
      answer: {
        problems: [expect.stringContaining("begin with fol_team_, fol_.")],
      },
    });
  });
});

test("without an ID there is nothing to explain", async () => {
  expect(await type("explain")).toMatchObject({ code: 2, err: "Which ID?" });
});
