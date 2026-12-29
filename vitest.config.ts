import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vitest/config";

const packages = fileURLToPath(new URL("packages", import.meta.url));

const entries: { [specifier: string]: string } = {
  "@priemskiyyy/mint": path.join(packages, "core/src/index.ts"),
  "@priemskiyyy/mint/testing": path.join(packages, "core/src/testing.ts"),
  "@priemskiyyy/mint/tools": path.join(packages, "core/src/tools.ts"),
  "@priemskiyyy/mint-drizzle/postgres": path.join(
    packages,
    "drizzle/src/postgres.ts",
  ),
  "@priemskiyyy/mint-drizzle/sqlite": path.join(
    packages,
    "drizzle/src/sqlite.ts",
  ),
  "@priemskiyyy/mint-drizzle/tools": path.join(
    packages,
    "drizzle/src/tools.ts",
  ),
  "@priemskiyyy/mint-effect": path.join(packages, "effect/src/index.ts"),
  "@priemskiyyy/mint-eslint": path.join(packages, "eslint/src/index.ts"),
  "@priemskiyyy/mint-hono": path.join(packages, "hono/src/index.ts"),
  "@priemskiyyy/mint-zod": path.join(packages, "zod/src/index.ts"),
};

// Tests run on the sources, so that nobody tests a build of yesterday. `src/ids` belongs to the package whose `/src/` folder holds the importer.
const sources: Plugin = {
  name: "mint-package-sources",
  enforce: "pre",
  resolveId(specifier, importer) {
    const entry = entries[specifier];

    if (entry !== undefined) {
      return entry;
    }

    const boundary = importer?.lastIndexOf("/src/") ?? -1;

    if (!specifier.startsWith("src/") || boundary < 0) {
      return null;
    }

    const file = `${importer?.slice(0, boundary)}/${specifier}`;
    const extension = [".ts", ".tsx"].find((one) => existsSync(file + one));

    if (extension === undefined) {
      return null;
    }

    return file + extension;
  },
};

/** What `scripts/verify-snippets.mjs` writes there from the README and the documentation, after it compiled. */
const SNIPPETS = [".artifacts/snippets/**/src/**/*.test.{ts,tsx}"];

const TESTS = ["packages/**/src/**/*.test.{ts,tsx}"];

/** What `scripts/verify-peers.mjs` copies there. */
const PEERS = ["tests/peers/*/src/**/*.test.ts"];

const includes: { [mode: string]: string[] } = {
  peers: PEERS,
  snippets: SNIPPETS,
};

export default defineConfig(({ mode }) => ({
  plugins: [sources],
  test: {
    globals: false,
    allowOnly: false,
    restoreMocks: true,
    // A law asks thousands of times, and a small runner has two processors.
    testTimeout: 60_000,
    include: includes[mode] ?? TESTS,
    coverage: {
      provider: "v8",
      reportsDirectory: ".artifacts/coverage",
      include: ["packages/**/src/**/*.{ts,tsx}"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "**/*.fixture.{ts,tsx}",
        "**/*.contracts.{ts,tsx}",
        "**/types/**",
      ],
      reporter: ["text", "json-summary"],
      thresholds: {
        lines: 100,
        statements: 100,
        functions: 100,
        branches: 100,
      },
    },
  },
}));
