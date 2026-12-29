import { DatabaseSync } from "node:sqlite";
import { startD1 } from "mint-databases/d1";
import { startPostgres } from "mint-databases/postgres";
import { Client } from "pg";
import type { Database } from "src/types/Database";
import type { Opened } from "src/types/Opened";

const OPENERS: { [One in Database]: () => Promise<Opened> } = {
  postgres: async () => {
    const { url, stop } = await startPostgres();
    const client = new Client({ connectionString: url });

    await client.connect();

    return {
      run: async (sql) => {
        await client.query(sql);
      },
      read: async (sql) => {
        const { rows }: { rows: { [column: string]: unknown }[] } =
          await client.query(sql);

        return rows;
      },
      stop: async () => {
        await client.end();
        stop();
      },
    };
  },
  d1: async () => {
    const { database, stop } = await startD1();

    return {
      // As a migration arrives there: each statement by itself, and all of them in one transaction.
      run: (sql) =>
        database.batch(
          sql.split(/;\s*(?:\n|$)/).flatMap((statement) => {
            if (statement.trim() === "") {
              return [];
            }

            return [database.prepare(statement)];
          }),
        ),
      read: async (sql) => {
        const { results } = await database.prepare(sql).all();

        return results;
      },
      stop,
    };
  },
  sqlite: () => {
    const database = new DatabaseSync(":memory:");

    return Promise.resolve({
      run: async (sql) => {
        try {
          await Promise.resolve(database.exec(sql));
        } catch (error) {
          if (database.isTransaction) {
            database.exec("ROLLBACK");
          }

          throw error;
        }
      },
      // Its rows have no prototype, and `toEqual` sees that.
      read: (sql) =>
        Promise.resolve(
          database
            .prepare(sql)
            .all()
            .map((row) => ({ ...row })),
        ),
      stop: () => {
        database.close();
      },
    });
  },
};

export const openDatabase = (name: Database) => OPENERS[name]();
