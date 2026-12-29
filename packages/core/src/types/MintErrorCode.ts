/**
 * What the programmer did wrong. A wrong ID is no mistake of this kind: `parse` answers it.
 *
 * - `"bad prefix"`: a prefix that no ID of ours can begin with.
 * - `"prefix taken"`: two kinds that nobody could tell apart.
 * - `"name taken"`: a kind called `which` or `either`, which are functions of Mint.
 * - `"no random"`: this platform has no good random numbers.
 * - `"broken random"`: the random numbers are always the same.
 * - `"broken clock"`: the clock says no time that an ID can hold.
 * - `"no id"`: `at` or `uuid` got a text that nobody parsed.
 */
export type MintErrorCode =
  | "bad prefix"
  | "prefix taken"
  | "name taken"
  | "no random"
  | "broken random"
  | "broken clock"
  | "no id";
