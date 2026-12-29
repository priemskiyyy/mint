import { readMint } from "src/utils/internal/readMint";
import type { AnyIds } from "src/types/AnyIds";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { Maker } from "src/types/internal/Maker";

// `create`, `uuid` and `from` come together or not at all.
const isMaker = (kind: LooseKind): kind is Maker => kind.create !== undefined;

/** The kinds whose IDs we make. */
export const listMakers = (ids: AnyIds) => readMint(ids).kinds.filter(isMaker);
