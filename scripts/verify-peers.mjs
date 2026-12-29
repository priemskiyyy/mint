import { spawnSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { workspace } from "./packages.mjs";

// A peer range is a promise about versions that nobody here works with. Each folder in `tests/peers` pins one of them, and gets the sources and the tests of its package for one run, of the compiler and of Vitest.

const folder = path.join(workspace, "tests/peers");
const bin = path.join(workspace, "node_modules/.bin");

const readJson = (...file) =>
  JSON.parse(readFileSync(path.join(...file), "utf8"));

const run = (command, args, cwd) => {
  const { status, stdout, stderr } = spawnSync(path.join(bin, command), args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });

  return { isGood: status === 0, output: `${stdout}${stderr}` };
};

const cases = readdirSync(folder).flatMap((name) => {
  const { mint, dependencies } = readJson(folder, name, "package.json");

  const { peerDependencies } = readJson(
    workspace,
    "packages",
    mint,
    "package.json",
  );

  return Object.entries(peerDependencies).flatMap(([peer, range]) => {
    if (peer === "@priemskiyyy/mint") {
      return [];
    }

    return [{ name, source: mint, peer, range, version: dependencies[peer] }];
  });
});

const problems = [];

// Every version from which a range begins has to be here, or the range says more than anybody has seen.
for (const { peer, range } of cases) {
  for (const [, floor] of range.matchAll(/>=(\S+)/g)) {
    if (!cases.some((one) => one.peer === peer && one.version === floor)) {
      problems.push(`Nothing in tests/peers has ${peer} ${floor}.`);
    }
  }
}

const clean = () => {
  for (const { name } of cases) {
    rmSync(path.join(folder, name, "src"), { recursive: true, force: true });
  }
};

clean();

try {
  for (const [name, source] of new Map(
    cases.map((one) => [one.name, one.source]),
  )) {
    cpSync(
      path.join(workspace, "packages", source, "src"),
      path.join(folder, name, "src"),
      { recursive: true },
    );

    const { isGood, output } = run(
      "tsc",
      ["--noEmit"],
      path.join(folder, name),
    );

    if (!isGood) {
      problems.push(`${name} does not compile:\n${output}`);
    }
  }

  const { isGood, output } = run(
    "vitest",
    ["run", "--mode", "peers"],
    workspace,
  );

  const [, count] = /Tests\s+(\d+) passed/.exec(output) ?? [];

  if (!isGood || count === undefined) {
    problems.push(output);
  }

  if (problems.length === 0) {
    const versions = cases.map(({ peer, version }) => `${peer} ${version}`);

    console.log(`${count} tests pass with ${versions.join(", ")}.`);
  }
} finally {
  clean();
}

if (problems.length > 0) {
  console.error([...new Set(problems)].join("\n"));
  process.exit(1);
}
