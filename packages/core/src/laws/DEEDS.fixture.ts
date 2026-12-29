import type { Deed } from "src/laws/Life.fixture";

/** By how many milliseconds the clock moves, and how many IDs are made then. */
export const DEEDS = {
  "stands still": { by: 0, makes: 1 },
  ticks: { by: 1, makes: 1 },
  jumps: { by: 40, makes: 1 },
  "slips back": { by: -1, makes: 1 },
  "loses a day": { by: -86_400_000, makes: 1 },
  // More than the counter has room for after its start.
  "is busy": { by: 0, makes: 2100 },
} satisfies { [One in Deed]: { by: number; makes: number } };
