/** A text in SQL, whatever is in it. */
export const quoteText = (text: string) => `'${text.replaceAll("'", "''")}'`;
