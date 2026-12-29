import { defineConfig } from "tsdown";

// How a library takes Mint in, so that whoever installs it needs no Mint. `scripts/verify-packages.mjs` builds this with a Mint that was packed and installed, and looks into what comes out.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "es2022",
  platform: "neutral",
  dts: true,
  unbundle: true,
  clean: true,
  sourcemap: true,
  // Any other package that gets in would be a mistake, and fails the build.
  deps: { onlyBundle: ["@priemskiyyy/mint"] },
  // Its license has to go along with every copy.
  copy: [{ from: "node_modules/@priemskiyyy/mint/LICENSE", to: "dist/mint" }],
  outputOptions: {
    // Without this it would lie in `dist/node_modules/.pnpm/@priemskiyyy_mint@0.1.0/node_modules/…`.
    entryFileNames: ({ name }) =>
      `${name.replace(/^node_modules\/.*\/mint\/dist\//, "mint/")}.js`,
  },
});
