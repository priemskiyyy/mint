import type { AnyKind } from "@priemskiyyy/mint";
import { integer, text } from "drizzle-orm/sqlite-core";
import type { ColumnOptions } from "src/types/ColumnOptions";
import type { SqliteIdColumn } from "src/types/SqliteIdColumn";
import { hold } from "src/utils/internal/hold";
import { readSort } from "src/utils/internal/readSort";

/**
 * A column of SQLite that holds IDs of one kind, and no other compiles. A `number()` is an `integer` there, and everything else a `text`. For D1, Turso and a phone, too.
 *
 * @example
 * ```ts
 * const files = sqliteTable("files", {
 *   id: key(ids.file),
 *   folder: column(ids.folder)
 *     .notNull()
 *     .references(() => folders.id),
 *   owner: column(ids.either("user", "team"), { name: "owned_by" }),
 * });
 * ```
 */
export function column<One extends AnyKind>(
  kind: One,
  options?: ColumnOptions,
): SqliteIdColumn<One>;

export function column(
  kind: AnyKind,
  { name = "" }: ColumnOptions = {},
): object {
  if (readSort(kind) === "count") {
    return hold(integer(name), { kind, as: "count" });
  }

  return hold(text(name), { kind, as: "text" });
}
