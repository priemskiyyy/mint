import type { AnyIds } from "src/types/AnyIds";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { MintOptions } from "src/types/MintOptions";
import { OPTIONS } from "src/utils/constants/OPTIONS";

type Mint = { options: Required<MintOptions>; kinds: LooseKind[] };

// Only `mint()` writes under this symbol, also the one of another copy of this module.
const isMint = (
  ids: object,
): ids is { [OPTIONS]: Required<MintOptions> } & {
  [name: string]: LooseKind;
} => OPTIONS in ids;

/** What a mint was made of, and its kinds as a list. */
export const readMint = (ids: AnyIds): Mint => {
  if (!isMint(ids)) {
    throw new TypeError(
      "Mint: these are no kinds. Give what `mint()` returned, and not a copy of it.",
    );
  }

  const options = ids[OPTIONS];

  // Beside the kinds there are the functions of Mint.
  const kinds = Object.values(ids).flatMap((kind) => {
    if (typeof kind === "function") {
      return [];
    }

    return [kind];
  });

  return { options, kinds };
};
