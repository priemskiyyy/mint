import type { AnyKind } from "@priemskiyyy/mint";
import type { KeyMarks } from "src/types/internal/KeyMarks";
import type { SqliteIdColumn } from "src/types/SqliteIdColumn";

/** A primary key of SQLite. Where we or the database make the ID, an insert leaves it out. */
export type SqliteKeyColumn<One extends AnyKind> = SqliteIdColumn<One> &
  KeyMarks<One, { hasDefault: true }>;
