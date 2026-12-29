import type { LooseKind } from "src/types/internal/LooseKind";

/** A kind whose IDs we make, at runtime. */
export type Maker = LooseKind &
  Required<Pick<LooseKind, "create" | "from" | "uuid">>;
