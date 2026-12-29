import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

/** It knows the types of this package, and so the ones of Mint. */
export const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      projectService: {
        allowDefaultProject: ["*.ts", "*.tsx"],
        defaultProject: "tsconfig.json",
      },
      tsconfigRootDir: new URL("..", import.meta.url).pathname,
    },
  },
});
