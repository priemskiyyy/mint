import { readFileSync } from "node:fs";

type Example = { name: string; typeid: string };

const isExample = (row: unknown): row is Example =>
  typeof row === "object" &&
  row !== null &&
  "name" in row &&
  typeof row.name === "string" &&
  "typeid" in row &&
  typeof row.typeid === "string";

/** The examples of the TypeID specification 0.3.0, as they are published. See the LICENSE beside them. */
export const readExamples = (file: "valid.json" | "invalid.json") => {
  const rows: unknown = JSON.parse(
    readFileSync(new URL(file, import.meta.url), "utf8"),
  );

  if (!Array.isArray(rows) || !rows.every(isExample)) {
    throw new Error(`${file} is not what TypeID publishes.`);
  }

  return rows;
};
