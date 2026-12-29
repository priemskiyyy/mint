import type { Id } from "src/types/Id";
import type { OwnKind } from "src/types/OwnKind";

/** A kind whose IDs begin with the moment at which they were made. Whoever has the ID can read it. */
export type TimedKind<Name extends string> = OwnKind<Name> & {
  /** When it was made. */
  at: (id: Id<Name>) => Date;
  /**
   * The lowest ID that a moment can have. It is for asking and belongs to nobody, so never keep it.
   *
   * @example
   * ```ts
   * where(and(gte(folders.id, ids.folder.since(monday)), lt(folders.id, ids.folder.since(tuesday))));
   * ```
   */
  since: (moment: Date) => Id<Name>;
};
