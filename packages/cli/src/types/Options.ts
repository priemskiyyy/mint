import type { Database } from "src/types/Database";

/** What stands behind each option, read and checked. */
export type Options = {
  /** The file with your `mint({ kinds })`. */
  ids: string | undefined;
  /** The file with your tables of Drizzle. */
  schema: string | undefined;
  /** `users.id`, as often as there are columns. */
  column: string[];
  database: Database | undefined;
  runs: number | undefined;
  processes: number | undefined;
  /** Whether nothing may be written, as in the CI. */
  frozen: boolean;
};
