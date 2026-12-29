/** What the clock does before an ID is made. */
export type Deed =
  "stands still" | "ticks" | "jumps" | "slips back" | "loses a day" | "is busy";

/** What happens in one process. */
export type Life = { deeds: Deed[] };
