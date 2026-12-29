import type { Database } from "src/types/Database";
import { CommandError } from "src/utils/CommandError";

/** Which database the SQL is for: the one of the tables, or the one that somebody typed. */
export const findDatabase = (
  typed: Database | undefined,
  tables: ("postgres" | "sqlite")[],
): Database => {
  const [found, second] = new Set(tables);

  if (second !== undefined) {
    throw new CommandError(
      "Some tables are of Postgres and some of SQLite. Give it one file at a time.",
    );
  }

  const database = typed ?? found;

  if (database === undefined) {
    throw new CommandError(
      "Which one is it? --database postgres, sqlite or d1",
    );
  }

  // D1 is a SQLite, and the tables cannot know that.
  if (
    found !== undefined &&
    (found === "postgres") !== (database === "postgres")
  ) {
    throw new CommandError(
      `The tables are of ${found}, and not of ${database}.`,
    );
  }

  return database;
};
