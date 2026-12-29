/** How the IDs of a test are made. */
export type TestMintOptions = {
  /** Another seed gives other IDs, and the same one the same. `1` when it is left out. */
  seed?: number;
  /** When it is in the test: a moment that stands still, or a clock that you move. `"2027-01-10T12:00:00Z"` when it is left out. */
  now?: Date | string | (() => number);
};
