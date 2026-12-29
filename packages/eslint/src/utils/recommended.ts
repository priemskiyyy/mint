import type { Config } from "src/types/Config";
import { plugin } from "src/utils/plugin";

/** Every rule, as a config of ESLint. `no-unchecked-id` needs the types of your project. */
export const recommended: Config = {
  name: "mint/recommended",
  plugins: { mint: plugin },
  rules: {
    "mint/no-plain-id": "error",
    "mint/no-random-uuid": "error",
    "mint/no-unchecked-id": "error",
  },
};
