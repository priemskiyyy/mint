import { readFileSync } from "node:fs";
import * as parser from "@typescript-eslint/parser";
import { ESLint } from "eslint";
import { defineConfig } from "eslint/config";
import { plugin, recommended } from "src/index";
import { config } from "typescript-eslint";
import { expect, test } from "vitest";

const folder = new URL("..", import.meta.url).pathname;

// The tests run at the root, also those with the oldest ESLint.
const read = (file: string) => readFileSync(`packages/eslint/${file}`, "utf8");

const eslint = new ESLint({
  cwd: folder,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ["*.ts"],
      languageOptions: {
        parser,
        parserOptions: {
          projectService: {
            allowDefaultProject: ["*.ts"],
            defaultProject: "tsconfig.json",
          },
          tsconfigRootDir: folder,
        },
      },
    },
    recommended,
  ],
});

/** Every example of the README, without the configs. */
const EXAMPLES = Array.from(
  read("README.md").matchAll(/^### `(.+)`$|^```ts\n([^]*?)^```$/gm),
).reduce<{ rule: string; code: string }[]>((found, [, rule, code = ""]) => {
  if (rule !== undefined) {
    return [...found, { rule, code }];
  }

  const last = found.at(-1);

  if (last === undefined || code.startsWith("// eslint.config.ts")) {
    return found;
  }

  return [...found, { rule: last.rule, code }];
}, []);

test("each rule has an example that is wrong and one that is right", () => {
  const rules = Object.keys(recommended.rules);

  expect(rules).toEqual(
    Object.keys(plugin.rules).map((name) => `mint/${name}`),
  );

  for (const rule of rules) {
    const examples = EXAMPLES.filter(
      (one) => one.rule === rule && one.code !== "",
    );

    expect(examples.map(({ code }) => code.includes("// wrong"))).toEqual([
      true,
      false,
    ]);
  }
});

test.each(EXAMPLES)(
  "$rule finds what the README says: $code",
  async ({ rule, code }) => {
    const [result] = await eslint.lintText(code, { filePath: "example.ts" });

    const wrong = code.split("\n").flatMap((line, index) => {
      if (!line.endsWith("// wrong")) {
        return [];
      }

      return [{ ruleId: rule, line: index + 1 }];
    });

    expect(
      result?.messages.map(({ ruleId, line }) => ({ ruleId, line })),
    ).toEqual(wrong);
  },
);

test("it says which version it is", () => {
  expect(JSON.parse(read("package.json"))).toMatchObject({
    name: plugin.meta.name,
    version: plugin.meta.version,
  });
});

test("the config is one for ESLint and for typescript-eslint", () => {
  expect(defineConfig(recommended)).toMatchObject([
    { name: "mint/recommended" },
  ]);
  expect(config(recommended)).toEqual([recommended]);
});
