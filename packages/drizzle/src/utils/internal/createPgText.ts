import type { OwnKind } from "@priemskiyyy/mint";
import { text, uuid } from "drizzle-orm/pg-core";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { PgColumnOptions } from "src/types/PgColumnOptions";
import { createPacked } from "src/utils/internal/createPacked";
import { hold } from "src/utils/internal/hold";
import { readSort } from "src/utils/internal/readSort";

/** A column of Postgres for every kind that is not a number. */
export const createPgText = (
  kind: LooseKind,
  { name = "", as }: PgColumnOptions<OwnKind<string>>,
) => {
  if (as === "uuid") {
    return hold(createPacked(kind, name), { kind, as });
  }

  if (readSort(kind) === "uuid") {
    return hold(uuid(name), { kind, as: "uuid" });
  }

  return hold(text(name), { kind, as: "text" });
};
