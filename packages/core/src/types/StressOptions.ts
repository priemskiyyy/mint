import type { AnyIds } from "src/types/AnyIds";

/** What `stress` makes IDs with, and how many. */
export type StressOptions = {
  /** The mint of your app itself, with its real clock and its real random numbers. */
  ids: AnyIds;
  /** `100_000` when it is left out. */
  runs?: number;
};
