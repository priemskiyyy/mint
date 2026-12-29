import type { Declarations } from "src/types/Declarations";
import type { Either } from "src/types/Either";
import type { FindableName } from "src/types/FindableName";
import type { Found } from "src/types/Found";
import type { KindOf } from "src/types/KindOf";

/**
 * What `mint()` gives you: every kind under its name, and two functions for an ID of an unknown one.
 *
 * @example
 * ```ts
 * const found = ids.which(text);
 *
 * if (found.status === "ok" && found.kind === "folder") {
 *   open(found.id); // Id<"folder">
 * }
 * ```
 */
export type Ids<Kinds extends Declarations = Declarations> = {
  [Name in keyof Kinds & string]: KindOf<Name, Kinds[Name]>;
} & {
  /** Which kind it is. `uuid()` and `number()` have no prefix, so nobody can tell, and they are not in the answer. */
  which: (value: unknown) => Found<Kinds> | { status: "invalid" };
  /** One of a few kinds, such as an owner who is a person or a team. It checks like a kind. */
  either: <Name extends FindableName<Kinds>>(
    ...names: [Name, ...Name[]]
  ) => Either<Name>;
};
