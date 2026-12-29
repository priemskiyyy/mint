import type { LooseKind } from "src/types/internal/LooseKind";
import type { Shape } from "src/types/internal/Shape";

/** A kind, beside what it was declared as. */
export type Made = { shape: Shape; kind: LooseKind };
