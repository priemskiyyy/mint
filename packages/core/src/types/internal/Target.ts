import type { Maker } from "src/types/internal/Maker";

/** What an attack begins with. */
export type Target = {
  /** The kind that is wanted, with IDs that are the same in every run. */
  kind: Maker;
  /** An ID of every other kind that we make. */
  others: string[];
};
