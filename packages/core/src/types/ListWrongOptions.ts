import type { AnyIds } from "src/types/AnyIds";
import type { OwnName } from "src/types/OwnName";

/** Which kind is wanted where the wrong ones arrive. */
export type ListWrongOptions<All extends AnyIds> = {
  ids: All;
  /** The kind that your code wants. It has to be one whose IDs we make. */
  kind: OwnName<All>;
  /** For an address, which holds nothing but text. A list with one ID in it is the same text there as the ID. */
  onlyText?: boolean;
};
