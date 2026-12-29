/** Rows with their first part in a column of its own. */
export const formatTable = (rows: [string, string][]) => {
  const width = Math.max(...rows.map(([name]) => name.length));

  return rows
    .map(([name, value]) => `  ${name.padEnd(width)}  ${value}`)
    .join("\n");
};
