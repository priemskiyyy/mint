import type { Declarations } from "src/types/Declarations";
import type { Random } from "src/types/Random";

/** What `mint()` is given. */
export type MintOptions<Kinds extends Declarations = Declarations> = {
  kinds: Kinds;
  /** What time it is, in milliseconds. `Date.now` when it is left out. */
  now?: () => number;
  /**
   * `crypto.getRandomValues` when it is left out. React Native has none of its own.
   *
   * @example
   * ```ts
   * mint({ kinds, random: Crypto.getRandomValues }); // expo-crypto
   * ```
   */
  random?: Random;
};
