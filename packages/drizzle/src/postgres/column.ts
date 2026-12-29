import type { AnyKind, OwnKind } from "@priemskiyyy/mint";
import { bigint } from "drizzle-orm/pg-core";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { PgColumnOptions } from "src/types/PgColumnOptions";
import type { PgIdColumn } from "src/types/PgIdColumn";
import { createPgText } from "src/utils/internal/createPgText";
import { hold } from "src/utils/internal/hold";
import { readSort } from "src/utils/internal/readSort";

/**
 * A column of Postgres that holds IDs of one kind, and no other compiles. A `uuid()` is a `uuid` there, a `number()` a `bigint`, and everything else a `text`.
 *
 * @example
 * ```ts
 * const files = pgTable("files", {
 *   id: key(ids.file),
 *   folder: column(ids.folder)
 *     .notNull()
 *     .references(() => folders.id),
 *   owner: column(ids.either("user", "team"), { name: "owned_by" }),
 * });
 * ```
 */
export function column<
  One extends AnyKind,
  const Options extends PgColumnOptions<One> = PgColumnOptions<One>,
>(kind: One, options?: Options): PgIdColumn<One, Options>;

export function column(
  kind: LooseKind,
  options: PgColumnOptions<OwnKind<string>> = {},
): object {
  if (readSort(kind) === "count") {
    return hold(bigint(options.name ?? "", { mode: "number" }), {
      kind,
      as: "count",
    });
  }

  return createPgText(kind, options);
}
