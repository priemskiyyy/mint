import type { Renamed } from "src/types/Renamed";
import type { Spec } from "src/types/Spec";

/** What stands behind the name of a kind: a prefix, a special form, or both together with what it was before. */
export type Declared = Renamed | Spec | string;
