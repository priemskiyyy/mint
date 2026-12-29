import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { integer, SQLiteTextBuilder } from "drizzle-orm/sqlite-core";
import type { Holding } from "src/types/internal/Holding";
import type { SortOf } from "src/types/internal/SortOf";

// Not by the answer of `text`: its versions 0.45 and 1.0 are declared in two ways, and one of them ends as `any`.
type SqliteText = InstanceType<typeof SQLiteTextBuilder>;

type SqliteColumns = {
  count: ReturnType<typeof integer<"number">>;
  text: SqliteText;
  // SQLite has no type for a UUID.
  uuid: SqliteText;
};

/** A column of SQLite for one kind, with everything that Drizzle can do with it. */
export type SqliteIdColumn<One extends AnyKind> = Holding<
  SqliteColumns[SortOf<One>],
  IdOf<One>
>;
