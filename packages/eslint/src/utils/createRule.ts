import { ESLintUtils } from "@typescript-eslint/utils";

/** A rule with a link to what it says about itself. */
export const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/priemskiyyy/mint/tree/main/packages/eslint#mint${name}`,
);
