import type { Plugin } from "src/types/Plugin";

/** A config for `defineConfig` of ESLint, and for `config` of typescript-eslint. */
export type Config = {
  name: string;
  plugins: { mint: Plugin };
  rules: {
    "mint/no-plain-id": "error";
    "mint/no-random-uuid": "error";
    "mint/no-unchecked-id": "error";
  };
};
