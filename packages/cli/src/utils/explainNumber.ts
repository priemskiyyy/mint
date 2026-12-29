import { mint, number } from "@priemskiyyy/mint";
import type { Explained } from "src/types/Explained";
import type { KnownKind } from "src/types/KnownKind";

const { counted } = mint({ kinds: { counted: number() } });

/** A number says nothing but which kinds are numbers. */
export const explainNumber = (text: string, kinds: KnownKind[]): Explained => {
  const parsed = counted.parse(text);

  const names = kinds.flatMap(({ declared: { form, name } }) => {
    if (form !== "number") {
      return [];
    }

    return [name];
  });

  if (parsed.status === "invalid") {
    return {
      status: "invalid",
      problem:
        "This is no number that an ID can be: it begins with 0, or it is larger than 9007199254740991.",
    };
  }

  if (kinds.length > 0 && names.length === 0) {
    return {
      status: "invalid",
      problem: "This is a number, and none of your kinds is one.",
    };
  }

  return {
    status: "ok",
    kinds: names,
    form: "number",
    id: parsed.id,
    isOld: false,
    made: null,
    uuid: null,
    same: [],
  };
};
