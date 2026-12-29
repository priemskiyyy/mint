import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/postgres.ts", "src/sqlite.ts", "src/tools.ts"],
  format: ["esm"],
  target: "es2022",
  platform: "neutral",
  dts: true,
  unbundle: true,
  clean: true,
  sourcemap: true,
});
