import type { Place } from "src/types/Place";

/** A column for people, the way `--column` takes it. */
export const formatPlace = ({ schema, table, column, isList }: Place) => {
  const name = [table, column].join(".").concat(isList ? "[]" : "");

  if (schema === undefined) {
    return name;
  }

  return `${schema}.${name}`;
};
