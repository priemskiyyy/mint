import type { AnyKind } from "@priemskiyyy/mint";
import { integer, text } from "drizzle-orm/sqlite-core";
import type { ColumnOptions } from "src/types/ColumnOptions";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { SqliteKeyColumn } from "src/types/SqliteKeyColumn";
import { hold } from "src/utils/internal/hold";
import { readSort } from "src/utils/internal/readSort";

/**
 * The primary key of a table in SQLite. An insert without an ID gets a new one: from Mint for a kind that we make, and from the database for a `number()`. An ID that somebody else makes has to be in the insert.
 *
 * @example
 * ```ts
 * const folders = sqliteTable("folders", {
 *   id: key(ids.folder),
 *   name: text().notNull(),
 * });
 *
 * const [folder] = await db.insert(folders).values({ name: "Trips" }).returning();
 * ```
 */
export function key<One extends AnyKind>(
  kind: One,
  options?: ColumnOptions,
): SqliteKeyColumn<One>;

export function key(
  kind: LooseKind,
  { name = "" }: ColumnOptions = {},
): object {
  if (readSort(kind) === "count") {
    // Without it, SQLite gives the number of a deleted row to the next one.
    const count = integer(name).primaryKey({ autoIncrement: true });

    return hold(count, { kind, as: "count" });
  }

  const column = hold(text(name), { kind, as: "text" }).primaryKey();
  const { create } = kind;

  if (create === undefined) {
    return column;
  }

  return column.$defaultFn(create);
}
