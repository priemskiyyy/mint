import { execFileSync } from "node:child_process";
import path from "node:path";
import { Miniflare } from "miniflare";
import { chromium } from "playwright";
import { build } from "vite";
import { packages, workspace } from "./packages.mjs";

// Runs the check of `tests/everywhere` in a Worker of Cloudflare, in Chrome and in every Node and Bun that it is given, with the build and not with the sources. The last place is a phone: `examples/expo` shows the same lines.
//
//   pnpm test:everywhere
//   NODES=/opt/node-24/bin/node:/opt/node-26/bin/node BUN=$(which bun) pnpm test:everywhere

const { NODES = "", BUN, CHROME } = process.env;
const source = path.join(workspace, "tests/everywhere/src");
const core = packages.find(({ manifest }) => manifest.name.endsWith("/mint"));

const bundle = async (entry, format) => {
  const [{ output }] = await build({
    configFile: false,
    root: workspace,
    logLevel: "error",
    resolve: {
      alias: [
        { find: /^src\//u, replacement: `${source}/` },
        {
          find: /^@priemskiyyy\/mint$/u,
          replacement: path.join(workspace, core.directory, "dist/index.js"),
        },
        {
          find: /^@priemskiyyy\/mint\/testing$/u,
          replacement: path.join(workspace, core.directory, "dist/testing.js"),
        },
      ],
    },
    build: {
      write: false,
      target: "es2022",
      lib: { entry: path.join(source, entry), formats: [format], name: "Mint" },
    },
  });

  return output[0].code;
};

const passed = [];
const failed = [];

const show = (place, lines) => {
  console.log(`${place}\n${lines.join("\n")}\n`);

  // Nothing at all would have no NO in it either.
  if (lines.length < 11 || lines.some((line) => !line.startsWith("ok "))) {
    failed.push(place);
  } else {
    passed.push(place);
  }
};

const worker = new Miniflare({
  workers: [
    {
      config: {
        name: "mint",
        compatibilityDate: "2026-12-01",
        // Without it a Worker has nothing of Node, and Mint must not need it.
        compatibilityFlags: ["no_nodejs_compat", "no_nodejs_compat_v2"],
        manifest: {
          mainModule: "worker.js",
          modulesRoot: "/",
          modules: {
            "worker.js": {
              type: "esm",
              contents: await bundle("worker.ts", "es"),
            },
          },
        },
      },
    },
  ],
});

const response = await worker.dispatchFetch("http://mint.test/");

show("workerd", (await response.text()).split("\n"));
await worker.dispose();

const page = await bundle("page.ts", "iife");

const browser = await chromium.launch(
  CHROME === undefined ? {} : { executablePath: CHROME },
);

const tab = await browser.newPage();

await tab.addScriptTag({ content: page });
show(`Chrome ${browser.version()}`, await tab.evaluate(() => globalThis.lines));
await browser.close();

const script = `${page}\nglobalThis.lines.then((lines) => console.log(lines.join("\\n")));`;

const runtimes = [process.execPath, ...NODES.split(":"), BUN ?? ""];

for (const runtime of runtimes.filter((file) => file !== "")) {
  const options = { encoding: "utf8" };
  const version = execFileSync(runtime, ["--version"], options).trim();
  const isBun = !version.startsWith("v");

  const lines = execFileSync(runtime, isBun ? ["run", "-"] : ["-"], {
    ...options,
    input: script,
  });

  show(
    isBun ? `Bun ${version}` : `Node ${version}`,
    lines.trimEnd().split("\n"),
  );
}

if (failed.length > 0) {
  console.error(`It is wrong in: ${failed.join("; ")}`);
  process.exit(1);
}

console.log(`Everything is right in ${passed.join(", ")}.`);
