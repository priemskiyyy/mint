import { createTestMint } from "src/testing/createTestMint";
import { listMakers } from "src/testing/internal/listMakers";
import { readMint } from "src/utils/internal/readMint";
import type { AnyIds } from "src/types/AnyIds";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { Target } from "src/types/internal/Target";
import type { TestMintOptions } from "src/types/TestMintOptions";

const listOthers = (kinds: LooseKind[], mine: LooseKind) =>
  kinds.flatMap((kind) => {
    // It is the same kind, or both have no prefix. Nobody can tell one bare UUID from another.
    if (kind.prefix === mine.prefix) {
      return [];
    }

    if (kind.create !== undefined) {
      return [kind.create()];
    }

    // One that somebody else makes. A number has no prefix, and is asked anyway.
    if (kind.prefix !== "") {
      return [`${kind.prefix}1`];
    }

    return [];
  });

/** The kind that somebody attacks, and what lies beside it. */
export const readTarget = (
  ids: AnyIds,
  name: string,
  options?: TestMintOptions,
): Target => {
  const test = createTestMint(ids, options);
  const makers = listMakers(test);
  const kind = makers.find((one) => one.name === name);

  if (kind === undefined) {
    const names = makers.map((one) => one.name).join(", ");

    throw new TypeError(
      `Mint: "${name}" is no kind whose IDs we make, so there is no good one to begin with. These are: ${names}.`,
    );
  }

  return { kind, others: listOthers(readMint(test).kinds, kind) };
};
