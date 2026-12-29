import { getTableColumns, is, Table } from "drizzle-orm";
import type { Column } from "drizzle-orm";
import { getTableConfig as readPg, PgTable } from "drizzle-orm/pg-core";
import {
  getTableConfig as readSqlite,
  SQLiteTable,
} from "drizzle-orm/sqlite-core";
import type { IdColumn } from "src/types/IdColumn";
import { readHeld } from "src/utils/internal/readHeld";

const readPlace = (
  table: unknown,
): Pick<IdColumn, "database" | "schema" | "table"> | undefined => {
  if (is(table, PgTable)) {
    const { name, schema } = readPg(table);

    return { database: "postgres", schema, table: name };
  }

  if (is(table, SQLiteTable)) {
    const { name } = readSqlite(table);

    return { database: "sqlite", schema: undefined, table: name };
  }

  return undefined;
};

/**
 * Every column that holds IDs, out of the module with your tables. What is no table there is left out, and so is a column that Mint did not make.
 *
 * @example
 * ```ts
 * import * as schema from "./db/schema";
 *
 * listColumns(schema).map(({ table, column }) => `${table}.${column}`);
 * // ["folders.id", "folders.owner"]
 * ```
 */
export const listColumns = (schema: object): IdColumn[] => {
  const tables = new Set<unknown>(Object.values(schema));

  return Array.from(tables).flatMap((table) => {
    if (!is(table, Table)) {
      return [];
    }

    const place = readPlace(table);

    if (place === undefined) {
      return [];
    }

    return Object.values(getTableColumns(table)).flatMap(
      (column: Pick<Column, "name" | "primary">) => {
        const held = readHeld(column);

        if (held === undefined) {
          return [];
        }

        return [
          { ...place, ...held, column: column.name, isKey: column.primary },
        ];
      },
    );
  });
};
