import type { Declarations } from "src/types/Declarations";
import type { Id } from "src/types/Id";
import type { Spec } from "src/types/Spec";

/** What `which` finds: one member for each kind with a prefix. So a `match` over `kind` stops compiling when a kind is added. */
export type Found<Kinds extends Declarations> = {
  [Name in keyof Kinds & string]: Kinds[Name] extends Spec<"number" | "uuid">
    ? never
    : { status: "ok"; kind: Name; id: Id<Name> };
}[keyof Kinds & string];
