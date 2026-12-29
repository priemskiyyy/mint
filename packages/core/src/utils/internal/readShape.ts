import type { Declared } from "src/types/Declared";
import type { Shape } from "src/types/internal/Shape";
import type { Spelling } from "src/types/internal/Spelling";
import type { Spec } from "src/types/Spec";

const readOld = (old: Spec<"hex"> | string): Spelling => {
  if (typeof old === "string") {
    return { form: "typeid", prefix: old };
  }

  return old;
};

/** What was declared, with nothing left out. */
export const readShape = (name: string, declared: Declared): Shape => {
  if (typeof declared === "string") {
    return { name, form: "typeid", prefix: declared, was: [] };
  }

  const { form = "typeid", prefix } = declared;

  if (form === "typeid" || form === "hex") {
    const was = "was" in declared ? declared.was.map(readOld) : [];

    return { name, form, prefix, was };
  }

  return { name, form, prefix };
};
