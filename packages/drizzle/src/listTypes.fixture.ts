type Column = { name: string; getSQLType: () => string };

/** Which type each column asks a database for. */
export const listTypes = ({ columns }: { columns: Column[] }) =>
  Object.fromEntries(columns.map((one) => [one.name, one.getSQLType()]));
