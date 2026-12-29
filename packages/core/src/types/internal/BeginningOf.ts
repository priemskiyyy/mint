import type { Declared } from "src/types/Declared";
import type { Renamed } from "src/types/Renamed";
import type { Spec } from "src/types/Spec";

type Written<One extends Spec<"hex"> | string> = One extends string
  ? // A text whose letters are not known here is only checked when it runs.
    string extends One
    ? never
    : `${One}_`
  : One extends { prefix: infer Prefix extends string }
    ? Written<Prefix>
    : never;

/** Everything that an ID of ours can begin with, also the old ones. `never` for what others make or what has no prefix. */
export type BeginningOf<One extends Declared> = One extends string
  ? Written<One>
  : One extends {
        was: infer Old extends Renamed["was"];
        prefix: infer Prefix extends string;
      }
    ? Written<Old[number] | Prefix>
    : One extends Spec<"hex", infer Prefix>
      ? Written<Prefix>
      : never;
