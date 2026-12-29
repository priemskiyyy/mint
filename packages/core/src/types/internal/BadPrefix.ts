import type { Declared } from "src/types/Declared";
import type { BeginningOf } from "src/types/internal/BeginningOf";
import type { IsPrefix } from "src/types/internal/IsPrefix";

type Bad<Beginning extends string> = Beginning extends `${infer Prefix}_`
  ? IsPrefix<Prefix> extends true
    ? never
    : Prefix
  : never;

/** The prefixes of a kind that no ID of ours can begin with. */
export type BadPrefix<One extends Declared> = Bad<BeginningOf<One>>;
