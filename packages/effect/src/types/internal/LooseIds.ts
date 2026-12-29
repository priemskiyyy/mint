import type { AnyIds } from "@priemskiyyy/mint";
import type { LooseKind } from "src/types/internal/LooseKind";

/** Any mint at runtime: its kinds, and beside them the functions of Mint. */
export type LooseIds = AnyIds & {
  either: (...names: string[]) => LooseKind;
} & { [name: string]: LooseKind | ((...given: never) => object) };
