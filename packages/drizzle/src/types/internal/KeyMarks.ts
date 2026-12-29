import type { AnyKind } from "@priemskiyyy/mint";
import type { SortOf } from "src/types/internal/SortOf";

/** What Drizzle has to know about a primary key: whether an insert can leave it out, and who makes it then. */
export type KeyMarks<One extends AnyKind, Counted> = {
  _: { isPrimaryKey: true; notNull: true };
} & (One extends { create: unknown }
  ? { _: { hasDefault: true; hasRuntimeDefault: true } }
  : SortOf<One> extends "count"
    ? { _: Counted }
    : unknown);
