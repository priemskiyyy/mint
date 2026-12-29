import type { AnyIds } from "@priemskiyyy/mint";

/** Whoever makes an ID needs this. `Ids.layer` or `Ids.test()` gives it. */
export type NeedsIds<All extends AnyIds> = {
  // In and out, so that a mint with one kind less or more is another one.
  "@priemskiyyy/mint-effect": (all: All) => All;
};
