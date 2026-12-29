import { writePostgres } from "src/sql/writePostgres";
import { writeSqlite } from "src/sql/writeSqlite";
import type { Command } from "src/types/Command";
import type { Database } from "src/types/Database";
import type { Io } from "src/types/Io";
import type { Move } from "src/types/Move";
import type { Turn } from "src/types/Turn";
import { CommandError } from "src/utils/CommandError";
import { describeLook } from "src/utils/describeLook";
import { findDatabase } from "src/utils/findDatabase";
import { findIds } from "src/utils/findIds";
import { findTurn } from "src/utils/findTurn";
import { formatPlace } from "src/utils/formatPlace";
import { listKinds } from "src/utils/listKinds";
import { listOnce } from "src/utils/listOnce";
import { listPlaces } from "src/utils/listPlaces";
import { readPlace } from "src/utils/readPlace";

const WRITERS: { [One in Database]: (move: Move) => string } = {
  postgres: writePostgres,
  sqlite: (move) => ["BEGIN;", writeSqlite(move), "COMMIT;"].join("\n\n"),
  // D1 and drizzle-kit have a transaction of their own around everything that they get at once, and take no other.
  d1: writeSqlite,
};

/** How to give it to the database, so that all of it happens or nothing. */
const HINTS: { [One in Database]: string } = {
  postgres: "Nobody else reads or writes these tables until it is done.",
  sqlite:
    "In a terminal: sqlite3 -bail app.db < move.sql. For D1 and for drizzle-kit, write --database d1.",
  d1: "The database has to get all of it at once, as one migration or in one batch.",
};

const listFound = async (
  schema: string | undefined,
  { kind }: Turn,
  io: Io,
) => {
  if (schema === undefined) {
    return [];
  }

  if (kind === undefined) {
    throw new CommandError(
      "--schema needs your kinds, too. Write --ids and the file that exports your mint.",
    );
  }

  return listPlaces(schema, kind, io);
};

export const renamePrefix: Command = {
  words: ["from", "to"],
  options: ["schema", "column", "database", "ids"],
  says: "prints the SQL that moves the rows to another prefix or form, and never runs it",
  run: async ({ words: [from, to], options, io }) => {
    if (from === undefined || to === undefined) {
      throw new CommandError(
        "From which prefix to which one? Such as: mint rename usr mbr",
      );
    }

    const yours = await findIds(options.ids, io);
    const kinds = yours === undefined ? [] : listKinds(yours.ids);
    const turn = findTurn(kinds, { from, to });
    const found = await listFound(options.schema, turn, io);

    const texts = found.filter(({ as }) => as === "text");
    const deep = texts.find(({ depth }) => depth > 1);

    if (deep !== undefined) {
      throw new CommandError(
        `${deep.table}.${deep.column} holds lists of lists. This moves an ID or one list of them. So name the other columns with --column, and write this UPDATE yourself.`,
      );
    }

    const places = listOnce([
      ...options.column.map(readPlace),
      ...texts.map(({ depth, ...place }) => ({ ...place, isList: depth > 0 })),
    ]);

    if (places.length === 0) {
      throw new CommandError(
        "In which columns? Write --schema and the file with your tables of Drizzle, or --column users.id for each of them.",
      );
    }

    const database = findDatabase(
      options.database,
      found.map((one) => one.database),
    );

    const list = places.find(({ isList }) => isList);

    if (list !== undefined && database !== "postgres") {
      throw new CommandError(
        `${formatPlace(list)} is a list, and only Postgres has such columns.`,
      );
    }

    const notes = [
      `Every ${turn.from.map(describeLook).join(" or ")} becomes ${describeLook(turn.to)}. The UUID inside stays, and so does whatever is no ID.`,
      `In ${places.map(formatPlace).join(", ")}.`,
      ...found.flatMap(({ as, depth, ...place }) => {
        if (as === "text") {
          return [];
        }

        return [
          `${formatPlace({ ...place, isList: depth > 0 })} keeps the UUID without a prefix, so nothing changes there.`,
        ];
      }),
      "It does not reach IDs inside of JSON, in names of files, in caches or at other services.",
      `All of it happens, or nothing. ${HINTS[database]}`,
      "Stop the app, run it, and release. In between, neither the old code nor the new one finds every row.",
      ...(turn.todo === undefined ? [] : [`Your kinds need: ${turn.todo}`]),
      ...(turn.kind === undefined
        ? [
            "Nobody saw your kinds, so this moves only IDs with 26 signs. With --ids and the file that exports your mint, it also moves those in hex.",
          ]
        : []),
    ];

    const sql = WRITERS[database]({ ...turn, places });

    return {
      text: `${notes.map((note) => `-- ${note}`).join("\n")}\n\n${sql}`,
      data: {
        kind: turn.kind?.name ?? null,
        from: turn.from,
        to: turn.to,
        database,
        columns: places.map(formatPlace),
        todo: turn.todo ?? null,
        sql,
      },
    };
  },
};
