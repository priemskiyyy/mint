/** A column of a database. */
export type Place = {
  /** A schema of Postgres. Without one, it is wherever the database looks first. */
  schema: string | undefined;
  table: string;
  column: string;
  /** Whether it holds a list of IDs, as `text[]` does in Postgres. */
  isList: boolean;
};
