import { quoteText } from "src/sql/quoteText";
import { writeUpdates } from "src/sql/writeUpdates";
import type { Move } from "src/types/Move";
import type { Place } from "src/types/Place";

/** SQLite cannot raise an error of our own, but it repeats a path of JSON that it cannot read. */
const writeGuard = (places: Place[]) => {
  const named = places.map(
    ({ table, column }, index) =>
      `(${index}, ${quoteText(table)}, ${quoteText(column)})`,
  );

  return `-- Stops here when a foreign key would break or lose its link.
WITH
  named(spot, one, col) AS (VALUES ${named.join(", ")}),
  moved AS (SELECT min(spot) AS spot, lower(one) AS one, lower(col) AS col FROM named GROUP BY lower(one), lower(col)),
  links AS (
    SELECT
      child.name AS one,
      link."from" AS col,
      link."table" AS other,
      coalesce(
        link."to",
        (SELECT name FROM pragma_table_info(link."table") WHERE pk = link.seq + 1)
      ) AS target,
      link.on_update AS action
    FROM sqlite_master AS child, pragma_foreign_key_list(child.name) AS link
    WHERE child.type = 'table'
  )
SELECT json_extract('{}', 'Mint: ' || links.one || '.' || links.col || ' points to ' || links.other || '.' || links.target || '. Both have to move, and ' || links.one || '.' || links.col || ' first.')
FROM links
LEFT JOIN moved AS child ON child.one = lower(links.one) AND child.col = lower(links.col)
LEFT JOIN moved AS parent ON parent.one = lower(links.other) AND parent.col = lower(links.target)
WHERE coalesce(child.spot, parent.spot) IS NOT NULL
  AND (child.spot IS NULL OR parent.spot IS NULL OR (child.spot > parent.spot AND action NOT IN ('NO ACTION', 'CASCADE')));`;
};

/** drizzle-kit splits a migration here. Without it, some drivers run the first statement and say that all went well. */
const BREAK = "\n--> statement-breakpoint\n";

/** The whole move for SQLite. Whoever gets it has to put a transaction around it. */
export const writeSqlite = (move: Move) =>
  [
    "-- Foreign keys are compared at the end, and not after every line.\nPRAGMA defer_foreign_keys = ON;",
    writeGuard(move.places),
    ...writeUpdates(move, "instr"),
  ].join(BREAK);
