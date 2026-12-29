import { quoteName } from "src/sql/quoteName";
import type { Place } from "src/types/Place";

export const quoteTable = ({
  schema,
  table,
}: Pick<Place, "schema" | "table">) => {
  if (schema === undefined) {
    return quoteName(table);
  }

  return `${quoteName(schema)}.${quoteName(table)}`;
};
