import type { LooseKind } from "src/types/LooseKind";
import type { OwnLook } from "src/types/OwnLook";

/** From which looks to which one, and what your code has to say about it. */
export type Turn = {
  /** `undefined` when nobody knows your kinds. */
  kind: LooseKind | undefined;
  from: OwnLook[];
  to: OwnLook;
  /** What the code needs, when it does not say it yet. */
  todo: string | undefined;
};
