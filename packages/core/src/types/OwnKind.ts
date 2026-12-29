import type { Id } from "src/types/Id";
import type { Kind } from "src/types/Kind";
import type { Parsed } from "src/types/Parsed";

/** A kind whose IDs we make. */
export type OwnKind<Name extends string> = Kind<Name> & {
  /** A new one. It is greater than every ID that this process made before, of whatever kind. */
  create: () => Id<Name>;
  /** The same ID as a UUID, for a column or a service that wants one. */
  uuid: (id: Id<Name>) => string;
  /** The way back. It answers like `parse`. */
  from: (uuid: string) => Parsed<Id<Name>>;
};
