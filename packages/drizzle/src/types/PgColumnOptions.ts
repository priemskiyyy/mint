import type { AnyKind } from "@priemskiyyy/mint";
import type { ColumnOptions } from "src/types/ColumnOptions";

/** The same for Postgres, which has a type for a UUID. */
export type PgColumnOptions<One extends AnyKind> = ColumnOptions &
  (One extends { uuid: unknown; from: unknown }
    ? {
        /**
         * Keeps the ID as a UUID of 16 bytes, in place of a text of 30. The prefix is only seen outside of the database.
         *
         * @example
         * ```ts
         * id: key(ids.folder, { as: "uuid" }),
         * ```
         */
        as?: "uuid";
      }
    : unknown);
