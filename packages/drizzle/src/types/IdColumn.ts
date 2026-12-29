import type { AnyKind } from "@priemskiyyy/mint";

/** A column that `column` or `key` made, and where it is in the database. */
export type IdColumn = {
  database: "postgres" | "sqlite";
  /** A schema of Postgres. Without one, it is wherever the database looks first. */
  schema: string | undefined;
  table: string;
  column: string;
  isKey: boolean;
  /** How many lists are around an ID: none for one ID, and 1 for `text[]`. */
  depth: number;
  /** How the database keeps it. A `uuid` there has no prefix, whatever its kind has. */
  as: "count" | "text" | "uuid";
  kind: AnyKind;
};
