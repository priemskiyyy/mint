import type { AnyKind, IdOf } from "@priemskiyyy/mint";

/** The same answer as `readSort`, for the compiler. */
export type SortOf<One extends AnyKind> =
  IdOf<One> extends number
    ? "count"
    : One extends { uuid: unknown }
      ? One extends { at: unknown }
        ? "text"
        : "uuid"
      : "text";
