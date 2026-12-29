import type { Declared } from "src/types/Declared";
import type { Spec } from "src/types/Spec";

/** What an ID of somebody else begins with. */
export type ForeignBeginningOf<One extends Declared> =
  One extends Spec<"foreign", infer Prefix>
    ? // As with ours, what is not known here is only checked when it runs.
      string extends Prefix
      ? never
      : Prefix
    : never;
