import type { AnyIds } from "src/types/AnyIds";
import type { MintOptions } from "src/types/MintOptions";
import { mint } from "src/utils/mint";
import { readMint } from "src/utils/internal/readMint";

/**
 * The same kinds with another clock or other random. What is left out stays as it was.
 *
 * The two count apart from each other, so an ID of one can sort before an older one of the other. An app needs one mint and not this.
 *
 * @example
 * ```ts
 * const later = remint(ids, { now: () => clock.time() });
 * ```
 */
export function remint<All extends AnyIds>(
  ids: All,
  options: Omit<MintOptions, "kinds">,
): All;

export function remint(
  ids: AnyIds,
  options: Omit<MintOptions, "kinds">,
): object {
  const { kinds, now, random } = readMint(ids).options;

  return mint({
    kinds,
    now: options.now ?? now,
    random: options.random ?? random,
  });
}
