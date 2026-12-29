import type { Place } from "src/types/Place";
import { CommandError } from "src/utils/CommandError";

/** `users.id`, `app.users.id` with a schema, or `groups.members[]` for a list. */
export const readPlace = (text: string): Place => {
  const isList = text.endsWith("[]");
  const parts = text.replace(/\[\]$/, "").split(".");
  const [column, table, schema] = parts.toReversed();

  if (
    column === undefined ||
    table === undefined ||
    parts.length > 3 ||
    parts.includes("")
  ) {
    throw new CommandError(
      `--column is a table and a column, such as users.id, and not "${text}".`,
    );
  }

  return { schema, table, column, isList };
};
