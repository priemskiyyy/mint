/** How the IDs of a test are made. */
export type TestOptions = {
  /** Another seed gives other IDs, and the same one the same. `1` when it is left out. */
  seed?: number;
  /** When it is, for a test without a clock of its own. With `TestClock`, that one decides. `"2027-01-10T12:00:00Z"` when it is left out. */
  now?: Date | string;
};
