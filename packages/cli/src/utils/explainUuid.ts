import { mint, uuid } from "@priemskiyyy/mint";
import type { Explained } from "src/types/Explained";
import type { KnownKind } from "src/types/KnownKind";

/** `uuid()` takes every version, and only 7 has a time in it. */
const { bare, timed } = mint({ kinds: { bare: uuid(), timed: "any" } });

const readTime = (text: string) => {
  const parsed = timed.from(text);

  if (parsed.status === "invalid") {
    return null;
  }

  return timed.at(parsed.id);
};

/** A UUID without a prefix. It is one of a `uuid()`, or what a `uuid` column keeps of another ID. */
export const explainUuid = (text: string, kinds: KnownKind[]): Explained => {
  if (!bare.is(text)) {
    return {
      status: "invalid",
      problem:
        "This looks like a UUID and is none that Mint takes. It has to be in small letters, with a version from 1 to 8 and the right variant.",
    };
  }

  return {
    status: "ok",
    kinds: kinds.flatMap(({ declared: { form, name } }) => {
      if (form !== "uuid") {
        return [];
      }

      return [name];
    }),
    form: "uuid",
    id: text,
    isOld: false,
    made: readTime(text),
    uuid: text,
    same: kinds.flatMap(({ kind: { from }, declared: { prefix } }) => {
      const one = from?.(text);

      if (prefix === "" || one === undefined || one.status === "invalid") {
        return [];
      }

      return [one.id];
    }),
  };
};
