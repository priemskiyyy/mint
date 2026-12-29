type Column = {
  name: string;
  primary: boolean;
  getSQLType: () => string;
  autoIncrement?: boolean;
  dimensions?: number;
  generatedIdentity?: { type: string } | undefined;
};

const writeCount = ({ autoIncrement, generatedIdentity }: Column) => {
  if (generatedIdentity !== undefined) {
    return `generated ${generatedIdentity.type} as identity`;
  }

  if (autoIncrement === true) {
    return "autoincrement";
  }

  return "";
};

/** Drizzle 0.45 says "text[]" for a column of many, and 1.0 says "text" and beside it how deep it is. */
const writeType = (column: Column) =>
  `${column.getSQLType()}${"[]".repeat(column.dimensions ?? 0)}`;

/** The SQL that makes a table, by nothing but what the columns say. */
export const writeTable = ({
  name,
  columns,
}: {
  name: string;
  columns: Column[];
}) => {
  const lines = columns.map((column) =>
    [
      `"${column.name}"`,
      writeType(column),
      column.primary ? "primary key" : "",
      writeCount(column),
    ].join(" "),
  );

  return `create table "${name}" (${lines.join(", ")})`;
};
