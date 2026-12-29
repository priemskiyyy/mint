/** What ESLint takes as `plugins: { mint: plugin }`. */
export type Plugin = {
  meta: { name: string; version: string; namespace: string };
  /** ESLint and typescript-eslint disagree about the type of a rule, so this says nothing about it. */
  rules: Record<never, never>;
};
