import type { Options } from "src/types/Options";

/** How each option is written, for the help. */
export const OPTIONS: { [Name in keyof Options]: string } = {
  ids: "--ids <file>",
  frozen: "--frozen",
  schema: "--schema <file>",
  column: "--column <table.column>",
  database: "--database <postgres|sqlite|d1>",
  runs: "--runs <number>",
  processes: "--processes <number>",
};
