/** A real database of the tests. */
export type Opened = {
  /** Gives it a whole file of SQL, the way people do. */
  run: (sql: string) => Promise<unknown>;
  read: (sql: string) => Promise<{ [column: string]: unknown }[]>;
  stop: () => unknown;
};
