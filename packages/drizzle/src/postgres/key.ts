import type { AnyKind, OwnKind } from "@priemskiyyy/mint";
import { bigint } from "drizzle-orm/pg-core";
import type { LooseKind } from "src/types/internal/LooseKind";
import type { PgColumnOptions } from "src/types/PgColumnOptions";
import type { PgKeyColumn } from "src/types/PgKeyColumn";
import { createPgText } from "src/utils/internal/createPgText";
import { hold } from "src/utils/internal/hold";
import { readSort } from "src/utils/internal/readSort";

/**
 * The primary key of a table in Postgres. An insert without an ID gets a new one: from Mint for a kind that we make, and from the database for a `number()`. An ID that somebody else makes has to be in the insert.
 *
 * @example
 * ```ts
 * const folders = pgTable("folders", {
 *   id: key(ids.folder),
 *   name: text().notNull(),
 * });
 *
 * const [folder] = await db.insert(folders).values({ name: "Trips" }).returning();
 * ```
 */
export function key<
  One extends AnyKind,
  const Options extends PgColumnOptions<One> = PgColumnOptions<One>,
>(kind: One, options?: Options): PgKeyColumn<One, Options>;

export function key(
  kind: LooseKind,
  options: PgColumnOptions<OwnKind<string>> = {},
): object {
  if (readSort(kind) === "count") {
    const count = bigint(options.name ?? "", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity();

    return hold(count, { kind, as: "count" });
  }

  const column = createPgText(kind, options).primaryKey();
  const { create } = kind;

  if (create === undefined) {
    return column;
  }

  return column.$defaultFn(create);
}
