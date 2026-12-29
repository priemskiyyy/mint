import type { AnyIds } from "src/types/AnyIds";
import type { AttackOptions } from "src/types/AttackOptions";

/** Whom `fuzz` asks, and how often. */
export type FuzzOptions<All extends AnyIds> = Omit<
  AttackOptions<All>,
  "onlyText"
> & {
  /** `1000` when it is left out. */
  runs?: number;
  /** The same seed asks the same questions again. `1` when it is left out. */
  seed?: number;
};
