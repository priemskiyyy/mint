import { quoteTable } from "src/sql/quoteTable";
import { quoteText } from "src/sql/quoteText";
import { writeUpdates } from "src/sql/writeUpdates";
import type { Move } from "src/types/Move";

/** The whole move for Postgres, as one block. A block is one transaction in every client. */
export const writePostgres = (move: Move) => {
  const named = move.places.map(
    (place, index) =>
      `(${index}, ${quoteText(quoteTable(place))}::regclass, ${quoteText(place.column)})`,
  );

  const tables = Array.from(new Set(move.places.map(quoteTable)));

  const updates = writeUpdates(move, "strpos")
    .join("\n\n")
    .replaceAll(/^(?=.)/gm, "  ");

  return `DO $mint$
DECLARE
  link record;
  step text;
  name text;
  keys text[] := '{}';
  late text[] := '{}';
  back text[] := '{}';
  hidden text := current_setting('row_security');
BEGIN
  LOCK TABLE ${tables.join(", ")};

  -- Stops at a row that a policy hides from you, and does not leave it behind.
  SET LOCAL row_security = off;

  -- A foreign key of the whole table is not seen from there.
  FOR step IN
    SELECT oid::regclass FROM pg_class
    WHERE oid IN (${tables.map((table) => `${quoteText(table)}::regclass`).join(", ")}) AND (relispartition OR relkind NOT IN ('r', 'p'))
  LOOP
    RAISE EXCEPTION 'Mint: % is a view or a part of another table. Name the table itself.', step;
  END LOOP;

  FOR link IN
    WITH
      named(spot, one, col) AS (VALUES ${named.join(", ")}),
      moved AS (SELECT min(spot) AS spot, one, col FROM named GROUP BY one, col),
      links AS (
        SELECT
          con.conname AS name,
          con.connamespace::regnamespace AS home,
          CASE WHEN con.condeferrable THEN 'DEFERRABLE INITIALLY IMMEDIATE' ELSE 'NOT DEFERRABLE' END AS before,
          con.condeferred AS late,
          con.confupdtype AS action,
          con.conrelid::regclass AS one,
          child.attname AS col,
          con.confrelid::regclass AS other,
          parent.attname AS target
        FROM pg_constraint AS con
        CROSS JOIN LATERAL unnest(con.conkey, con.confkey) AS pair(child, parent)
        JOIN pg_attribute AS child ON child.attrelid = con.conrelid AND child.attnum = pair.child
        JOIN pg_attribute AS parent ON parent.attrelid = con.confrelid AND parent.attnum = pair.parent
        WHERE con.contype = 'f' AND con.conparentid = 0
      )
    SELECT links.*, child.spot AS child, parent.spot AS parent
    FROM links
    LEFT JOIN moved AS child ON child.one = links.one AND child.col = links.col
    LEFT JOIN moved AS parent ON parent.one = links.other AND parent.col = links.target
    WHERE coalesce(child.spot, parent.spot) IS NOT NULL
  LOOP
    -- Stops here when a foreign key would break or lose its link.
    IF link.child IS NULL OR link.parent IS NULL OR (link.child > link.parent AND link.action NOT IN ('a', 'c')) THEN
      RAISE EXCEPTION 'Mint: %.% points to %.%. Both have to move, and %.% first.', link.one, link.col, link.other, link.target, link.one, link.col;
    END IF;

    name := format('%s.%I', link.home, link.name);
    keys := keys || name;

    -- Foreign keys are compared at the end, and not after every line. Later they are as they were.
    IF link.late THEN
      late := late || name;
    ELSE
      EXECUTE format('ALTER TABLE %s ALTER CONSTRAINT %I DEFERRABLE INITIALLY DEFERRED', link.one, link.name);
      back := back || format('ALTER TABLE %s ALTER CONSTRAINT %I %s', link.one, link.name, link.before);
    END IF;
  END LOOP;

${updates}

  -- Only those, because the rest of the transaction may belong to others.
  IF keys <> '{}' THEN
    EXECUTE format('SET CONSTRAINTS %s IMMEDIATE', array_to_string(keys, ', '));
  END IF;

  FOREACH step IN ARRAY back LOOP
    EXECUTE step;
  END LOOP;

  IF late <> '{}' THEN
    EXECUTE format('SET CONSTRAINTS %s DEFERRED', array_to_string(late, ', '));
  END IF;

  PERFORM set_config('row_security', hidden, true);
END
$mint$;`;
};
