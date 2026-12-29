import type { LooseKind } from "src/types/internal/LooseKind";

const TWINS: [letter: string, twin: string][] = [
  ["a", "а"],
  ["c", "с"],
  ["e", "е"],
  ["o", "о"],
  ["p", "р"],
  ["s", "ѕ"],
  ["x", "х"],
  ["y", "у"],
];

/** The first letter that has a twin in Cyrillic becomes that twin. */
const swapLetter = (id: string) => {
  for (const [letter, twin] of TWINS) {
    if (id.includes(letter)) {
      return id.replace(letter, twin);
    }
  }

  return id;
};

/** The same time and count in a UUID of version 4, as other libraries take it. */
const toVersionFour = (id: string) =>
  id
    .replace(/_(.{10})[ef](.{15})$/, "_$18$2")
    .replace(/_(.{12})7(.{19})$/, "_$14$2");

/** What people, other services and other code send where an ID belongs. Some of these change nothing in some forms, and those are left out. */
export const createWrong = (
  { prefix }: Pick<LooseKind, "prefix">,
  id: string,
  others: string[],
): [string, unknown][] => {
  const all: [string, unknown][] = [
    ...others.map((other): [string, unknown] => [
      "an id of another kind",
      other,
    ]),
    ["an id of a kind that nobody has", `x${id}`],
    ["an id that is cut off", id.slice(0, -1)],
    ["an id that lost its beginning", id.slice(1)],
    ["an id with one sign too many", `${id}0`],
    ["an id in capitals", id.toUpperCase()],
    [
      "an id with one capital",
      id.replace(/[a-z]/, (sign) => sign.toUpperCase()),
    ],
    ["a blank before it", ` ${id}`],
    ["a blank behind it", `${id} `],
    ["a new line behind it", `${id}\n`],
    ["a sign behind it that nobody sees", `${id}\u200b`],
    ["a zero byte behind it", `${id}\0`],
    ["quotes around it", `"${id}"`],
    ["a piece of SQL behind it", `${id}' OR '1'='1`],
    ["the prefix alone", `${prefix}_`],
    ["the id without its prefix", id.slice(id.lastIndexOf("_") + 1)],
    ["a dash in place of the underscore", id.replace(/_(?=[^_]*$)/, "-")],
    ["a letter of another alphabet that looks the same", swapLetter(id)],
    ["an id that is too large", id.replace(/_.(.{25})$/, "_8$1")],
    ["a letter that looks like a digit", `${id.slice(0, -1)}o`],
    ["an id around a uuid of version 4", toVersionFour(id)],
    ["two ids", `${id},${id}`],
    ["the same id twice", `${id}${id}`],
    ["nothing", ""],
    ["the text null", "null"],
    ["the text undefined", "undefined"],
    ["null", null],
    ["undefined", undefined],
    ["a number", 1],
    ["true", true],
    ["a list with an id in it", [id]],
    ["an empty list", []],
    ["an object with an id in it", { id }],
    ["an object that says it is one", { toString: () => id }],
    ["a String object, made with new String(id)", new String(id)],
  ];

  return all.filter(([, value]) => value !== id);
};
