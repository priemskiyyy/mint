import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { bigint, customType, text, uuid } from "drizzle-orm/pg-core";
import type { Holding } from "src/types/internal/Holding";
import type { SortOf } from "src/types/internal/SortOf";

type PgColumns = {
  count: ReturnType<typeof bigint<"number">>;
  text: ReturnType<typeof text>;
  uuid: ReturnType<typeof uuid>;
};

type PgPacked<Value> = ReturnType<
  ReturnType<typeof customType<{ data: Value; driverData: string }>>
>;

/** A column of Postgres for one kind, with everything that Drizzle can do with it. */
export type PgIdColumn<One extends AnyKind, Options = unknown> = Holding<
  Options extends { as: "uuid" } ? PgPacked<IdOf<One>> : PgColumns[SortOf<One>],
  IdOf<One>
>;
