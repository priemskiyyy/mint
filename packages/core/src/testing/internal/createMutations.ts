import type { createRandom } from "src/testing/internal/createRandom";

type Mutation = { what: string; change: (id: string) => string };

const LETTERS = Array.from("0123456789abcdefghijklmnopqrstuvwxyz");

const STRANGE = [
  ..."ABCXYZ-_.,:;/\\%&#?+*'\"()[]{}<>|~^$@! \t\n\r\0",
  "é",
  "ß",
  "а",
  "０",
  "\u0301",
  "\u200b",
  "\u202e",
  "\ufeff",
  "\u{1fa99}",
];

/** Everything that may happen to an ID on its way, with a place that is drawn. Some of these give a good ID now and then, so whoever asks has to compare. */
export const createMutations = (
  draw: ReturnType<typeof createRandom>,
  others: string[],
): Mutation[] => {
  const pick = (all: string[]) => {
    const at = draw(all.length);

    return all.slice(at, at + 1).join("");
  };

  const replace = (id: string, sign: string) => {
    const at = draw(id.length);

    return `${id.slice(0, at)}${sign}${id.slice(at + 1)}`;
  };

  const insert = (id: string, text: string) => {
    const at = draw(id.length + 1);

    return `${id.slice(0, at)}${text}${id.slice(at)}`;
  };

  const mixed: Mutation[] = others.flatMap((other) => [
    { what: "an id of another kind", change: () => other },
    {
      what: "an id with the end of another kind",
      change: (id) => {
        const at = draw(id.length);

        return `${id.slice(0, at)}${other.slice(at)}`;
      },
    },
  ]);

  return [
    ...mixed,
    { what: "a good id", change: (id) => id },
    {
      what: "an id with another letter in it",
      change: (id) => replace(id, pick(LETTERS)),
    },
    {
      what: "an id with a strange sign in it",
      change: (id) => replace(id, pick(STRANGE)),
    },
    {
      what: "an id with one letter too many",
      change: (id) => insert(id, pick(LETTERS)),
    },
    {
      what: "an id with a strange sign too many",
      change: (id) => insert(id, pick(STRANGE)),
    },
    { what: "an id with a sign less", change: (id) => replace(id, "") },
    {
      what: "an id with two signs swapped",
      change: (id) => {
        const at = draw(id.length - 1);

        return `${id.slice(0, at)}${id.charAt(at + 1)}${id.charAt(at)}${id.slice(at + 2)}`;
      },
    },
    {
      what: "an id with one capital",
      change: (id) => {
        const at = draw(id.length);

        return `${id.slice(0, at)}${id.charAt(at).toUpperCase()}${id.slice(at + 1)}`;
      },
    },
    { what: "a piece of an id", change: (id) => id.slice(draw(id.length)) },
    {
      what: "the beginning of an id",
      change: (id) => id.slice(0, draw(id.length)),
    },
    {
      what: "an id with a piece of itself in it",
      change: (id) => insert(id, id.slice(draw(id.length))),
    },
    {
      what: "an id with a sign written as in an address",
      change: (id) => {
        const at = draw(id.length);
        const code = id.charCodeAt(at).toString(16);

        return `${id.slice(0, at)}%${code}${id.slice(at + 1)}`;
      },
    },
  ];
};
