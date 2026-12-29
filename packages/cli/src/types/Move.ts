import type { OwnLook } from "src/types/OwnLook";
import type { Place } from "src/types/Place";

/** Which IDs change their look, and where they are. */
export type Move = {
  /** Every look that is over. */
  from: OwnLook[];
  to: OwnLook;
  /** In this order, so that a column comes before the one that it points to. */
  places: Place[];
};
