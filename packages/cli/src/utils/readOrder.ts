import { parseArgs } from "node:util";
import type { Database } from "src/types/Database";
import type { Options } from "src/types/Options";
import type { Order } from "src/types/Order";
import { CommandError } from "src/utils/CommandError";

const readAmount = (name: keyof Options, text: string | undefined) => {
  if (text === undefined) {
    return undefined;
  }

  if (!/^[1-9]\d{0,8}$/.test(text)) {
    throw new CommandError(
      `--${name} is a whole number from 1, and not "${text}".`,
    );
  }

  return Number.parseInt(text, 10);
};

const readDatabase = (text: string | undefined): Database | undefined => {
  if (
    text === undefined ||
    text === "d1" ||
    text === "postgres" ||
    text === "sqlite"
  ) {
    return text;
  }

  throw new CommandError(
    `--database is postgres, sqlite or d1, and not "${text}". Turso and a phone are sqlite.`,
  );
};

export const readOrder = (given: string[]): Order => {
  const { values, positionals } = parseArgs({
    args: given,
    allowPositionals: true,
    options: {
      ids: { type: "string" },
      schema: { type: "string" },
      column: { type: "string", multiple: true },
      database: { type: "string" },
      runs: { type: "string" },
      processes: { type: "string" },
      frozen: { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });

  const { json = false, help = false, ...typed } = values;
  const [name, ...words] = positionals;

  return {
    name,
    words,
    options: {
      ids: typed.ids,
      schema: typed.schema,
      column: typed.column ?? [],
      database: readDatabase(typed.database),
      runs: readAmount("runs", typed.runs),
      processes: readAmount("processes", typed.processes),
      frozen: typed.frozen ?? false,
    },
    typed: Object.keys(typed),
    isJson: json,
    isHelp: help,
  };
};
