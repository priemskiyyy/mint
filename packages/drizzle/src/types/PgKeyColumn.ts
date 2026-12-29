import type { AnyKind } from "@priemskiyyy/mint";
import type { KeyMarks } from "src/types/internal/KeyMarks";
import type { PgIdColumn } from "src/types/PgIdColumn";

/** A primary key of Postgres. Where we or the database make the ID, an insert leaves it out. */
export type PgKeyColumn<One extends AnyKind, Options = unknown> = PgIdColumn<
  One,
  Options
> &
  KeyMarks<One, { hasDefault: true; identity: "always" }>;
