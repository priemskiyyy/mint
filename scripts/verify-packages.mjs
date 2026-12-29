import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "tsdown";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";

const artifacts = path.join(workspace, ".artifacts");
const consumer = mkdtempSync(path.join(tmpdir(), "mint-consumer-"));

const run = (command, args, cwd = consumer) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

/** Puts a package that passed next to its checksum, where publish.yml finds it. */
const stage = ({ name }, tarball) => {
  const directory = path.join(artifacts, "release", name);
  const file = path.basename(tarball);
  const hash = createHash("sha256").update(readFileSync(tarball)).digest("hex");

  mkdirSync(directory, { recursive: true });
  copyFileSync(tarball, path.join(directory, file));
  writeFileSync(path.join(directory, "SHA256SUMS"), `${hash}  ${file}\n`);
};

const listEntries = ({ exports = {}, bin = {} }) =>
  [
    ...Object.values(exports).flatMap(({ types, import: source }) => [
      types,
      source,
    ]),
    ...Object.values(bin),
  ].map((file) => path.normalize(file));

/** What an app downloads for this, in bytes, minified and with gzip. */
const measure = async (code) => {
  const entry = path.join(consumer, "measured.js");

  writeFileSync(entry, code);

  const { bundles } = await build({
    config: false,
    cwd: consumer,
    entry: { measured: entry },
    platform: "neutral",
    minify: true,
    dts: false,
    write: false,
    clean: false,
    logLevel: "error",
    deps: { alwaysBundle: [/./] },
  });

  return gzipSync(
    bundles
      .flatMap(({ chunks }) => chunks.map((chunk) => chunk.code ?? ""))
      .join(""),
  ).byteLength;
};

// A little more than it is today, so that nobody makes it heavy without noticing.
const SIZES = {
  "the core": {
    code: 'export { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";',
    limit: 4_050,
  },
  "one kind": {
    code: 'import { mint } from "@priemskiyyy/mint"; export const ids = mint({ kinds: { folder: "fol" } });',
    limit: 4_000,
  },
};

/** Uses what is published like an app does, and like its tests do. */
const APP = `import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import type { Id, IdOf, Parsed } from "@priemskiyyy/mint";
import { attack, createTestMint, stress } from "@priemskiyyy/mint/testing";
import { inspect } from "@priemskiyyy/mint/tools";
import { key as createPgKey } from "@priemskiyyy/mint-drizzle/postgres";
import { column, key } from "@priemskiyyy/mint-drizzle/sqlite";
import { listColumns } from "@priemskiyyy/mint-drizzle/tools";
import { effect } from "@priemskiyyy/mint-effect";
import { param } from "@priemskiyyy/mint-hono";
import { zod } from "@priemskiyyy/mint-zod";
import { pgTable } from "drizzle-orm/pg-core";
import { sqliteTable } from "drizzle-orm/sqlite-core";
import { Effect } from "effect";
import { Hono } from "hono";

// Without a type of its own, so that a declaration has to name what it is.
export const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr", hex("usr")] },
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

type Folder = IdOf<typeof ids.folder>;

const made: Folder = createTestMint(ids, { seed: 1 }).folder.make(1);
const read: Parsed<Id<"user">> = ids.user.parse(made.replace("fol", "usr"));

export const files = sqliteTable("files", {
  id: key(ids.folder),
  owner: column(ids.either("user", "customer")),
});

export const users = pgTable("users", { id: createPgKey(ids.user) });

export const app = new Hono().get(
  "/folders/:folder",
  param("folder", ids.folder),
  (context) => context.json({ folder: context.req.valid("param").folder }),
);

// Its declaration has to name what \`param\` gives.
export const check = param("folder", ids.folder);

const { folder, Ids } = effect(ids);

console.log(
  JSON.stringify([
    made,
    read,
    ids.which(made).status,
    (await app.request("/folders/" + made)).status,
    (await app.request("/folders/usr_1")).status,
    zod(ids.folder).safeParse("usr_1").success,
    Effect.runSync(Effect.provide(folder.create, Ids.test())).slice(0, 4),
    listColumns({ files, users }).map(({ table, column }) => table + "." + column),
    inspect(ids).length,
    await attack({ ids, kind: "folder", takes: (value) => ids.folder.is(value) }),
    await stress({ ids, runs: 1000 }),
  ]),
);
`;

const ANSWER = [
  "fol_01mbzqgfg0e008000000000001",
  { status: "ok", id: "mbr_01mbzqgfg0e008000000000001" },
  "ok",
  200,
  404,
  false,
  "fol_",
  ["files.id", "files.owner", "users.id"],
  5,
  [],
  [],
];

/** The types are published too, so a slip has to be one there. */
const SLIPS = [
  [
    `import { ids } from "./app.ts";

export const slip = ids.folder.at(ids.user.create());
`,
    "TS2345",
  ],
  [
    `import { files, ids } from "./app.ts";

export const slip: typeof files.$inferInsert = { id: ids.user.create() };
`,
    "TS2322",
  ],
  [
    `import { mint } from "@priemskiyyy/mint";

export const slip = mint({ kinds: { folder: "Fol" } });
`,
    "TS2322",
  ],
];

/** What the borders are for. An app brings them, and here they come from the workspace. */
const PEERS = [
  ["drizzle", "drizzle-orm"],
  ["effect", "effect"],
  ["eslint", "eslint"],
  ["eslint", "typescript"],
  ["eslint", "typescript-eslint"],
  ["eslint", "@typescript-eslint/utils"],
  ["hono", "hono"],
  ["zod", "zod"],
];

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

// The compiler copies what `Schema.TaggedError` of Effect gives into the declaration of each error. Its `readonly` is Effect's.
const EFFECT_BASE = /^declare const \w+_base: Schema\.Class</;

/** The installed command, on files that nobody has compiled, and that were written for a bundler. */
const verifyCommand = () => {
  // `mint check` answers otherwise in a CI, and this script runs in one, too.
  const ask = (CI, args) => {
    const { status, stdout, stderr } = spawnSync(
      "node_modules/.bin/mint",
      args,
      {
        cwd: consumer,
        encoding: "utf8",
        timeout: 60_000,
        env: { ...process.env, CI },
      },
    );

    return { status, stdout, stderr };
  };

  const command = (...args) => ask("", args);

  const write = (name, text) => {
    writeFileSync(path.join(consumer, "src", name), text);
  };

  mkdirSync(path.join(consumer, "src"));
  write("prefixes.ts", 'export const FOLDER = "fol";\n');
  write(
    "ids.ts",
    `import { stdout } from "node:process";
import { mint } from "@priemskiyyy/mint";
import { FOLDER } from "src/prefixes";

console.log("somebody talks");
process.stdout.write("somebody writes\\n");
stdout.write("somebody imports it\\n");

export const ids = mint({
  kinds: { folder: FOLDER, user: { prefix: "mbr", was: ["usr"] } },
});
`,
  );
  write(
    "tables.ts",
    `import { key } from "@priemskiyyy/mint-drizzle/sqlite";
import { sqliteTable } from "drizzle-orm/sqlite-core";
import { ids } from "./ids";

export const users = sqliteTable("users", { id: key(ids.user) });
`,
  );
  write(
    "attacks.ts",
    `import { attack } from "@priemskiyyy/mint/testing";
import { ids } from "./ids";

export const open = () =>
  attack({
    ids,
    kind: "folder",
    takes: (value) => typeof value === "string" && value.startsWith("fol_"),
  });
`,
  );
  write("never.ts", "export const open = () => new Promise(() => {});\n");
  write("leaving.ts", "process.exit(0);\n");
  write(
    "careless.ts",
    `Promise.reject(new Error("nobody awaits"));

export const open = () => [];
`,
  );

  const made = command("create", "folder");

  assert.equal(made.status, 0, made.stderr);
  assert.match(made.stdout, /^fol_[0-9a-z]{26}\n$/);
  assert.match(
    made.stderr,
    /somebody talks\nsomebody writes\nsomebody imports it/,
  );

  const explained = command("explain", made.stdout.trim(), "--json");

  assert.deepEqual(JSON.parse(explained.stdout).kinds, ["folder"]);
  assert.equal(command("explain", "fol_1").status, 1);

  const lock = path.join(consumer, "mint.lock.json");

  assert.equal(ask("true", ["check"]).status, 1);
  assert(!existsSync(lock), "a CI wrote the lock, and nobody commits it there");

  // The first time writes the lock, and then the prefix is gone.
  assert.equal(command("check").status, 0);
  assert(existsSync(lock));
  write("prefixes.ts", 'export const FOLDER = "dir";\n');

  const lost = command("check");

  assert.equal(lost.status, 1, lost.stderr);
  assert.match(lost.stdout, /folder was written as "fol_"/);

  write("prefixes.ts", 'export const FOLDER = "fol";\n');

  const { status, stdout } = command(
    ...["rename", "usr", "mbr", "--schema", "src/tables.ts"],
  );

  assert.equal(status, 0);
  assert.match(stdout, /UPDATE "users"/);

  const attacked = command("attack", "src/attacks.ts", "--json");

  assert.equal(attacked.status, 1, attacked.stderr);
  assert(JSON.parse(attacked.stdout).problems.length > 3);

  const stressed = command("stress", "--runs", "200000", "--processes", "3");

  assert.equal(stressed.status, 0, stressed.stderr + stressed.stdout);
  assert.match(stressed.stdout, /^Made 200,001 IDs in 3 processes\./);

  const careless = command("attack", "src/careless.ts");

  assert.equal(careless.status, 2, careless.stdout);
  assert.match(careless.stdout, /No problem was found\./);
  assert.match(careless.stderr, /nobody waited for it.*nobody awaits/s);

  for (const file of ["src/never.ts", "src/leaving.ts"]) {
    const { status: code, stderr } = command("attack", file);

    assert.equal(code, 2, file);
    assert.match(stderr, /The process ended before there was a report\./);
  }
};

/** The installed rules, in an app that has nothing but the README to go by. */
const verifyRules = () => {
  const readme = readFileSync(
    path.join(workspace, "packages/eslint/README.md"),
    "utf8",
  );

  const [, config] = /^```ts\n([^]*?)^```$/m.exec(readme);

  // Nothing in there is TypeScript, and without that ending ESLint needs no other package to read it.
  writeFileSync(path.join(consumer, "eslint.config.js"), config);
  writeFileSync(
    path.join(consumer, "careless.ts"),
    `import type { Id } from "@priemskiyyy/mint";

export type File = { id: string };

export const first = crypto.randomUUID();
export const second: Id<"file"> = JSON.parse(first);
`,
  );

  const lint = (file) => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      ["node_modules/eslint/bin/eslint.js", "--format", "json", file],
      { cwd: consumer, encoding: "utf8" },
    );

    assert.notEqual(status, 2, stderr);

    return JSON.parse(stdout).flatMap(({ messages }) =>
      messages.map(({ ruleId, line }) => `${ruleId} ${line}`),
    );
  };

  assert.deepEqual(lint("app.ts"), []);
  assert.deepEqual(lint("careless.ts"), [
    "mint/no-plain-id 3",
    "mint/no-random-uuid 5",
    "mint/no-unchecked-id 6",
  ]);
};

/** Asks a library that has Mint inside, in an app that has none. */
const LIBRARY_APP = `import { createQueue, type Job, type JobId } from "some-library";

const queue = createQueue();
const job: Job = queue.add("taxes");
const id: JobId = job.id;
const text: string = id;

console.log(queue.find(text)?.folder, queue.parse("job_1").status);
`;

/** And in one that has a Mint of its own. */
const LIBRARY_SLIP = `import { mint, type Id } from "@priemskiyyy/mint";
import { createQueue } from "some-library";

const ids = mint({ kinds: { job: "job" } });
const open = (job: Id<"job">) => job;

open(ids.job.create());
open(createQueue().add("taxes").id);
`;

/** A library that has Mint inside, built by its own `tsdown.config.ts`. */
const verifyBundled = (tarball) => {
  const library = path.join(consumer, "library");
  const source = path.join(workspace, "tests/bundled");

  const { exports } = JSON.parse(
    readFileSync(path.join(source, "package.json"), "utf8"),
  );

  mkdirSync(library);

  for (const entry of ["src", "tsdown.config.ts"]) {
    cpSync(path.join(source, entry), path.join(library, entry), {
      recursive: true,
    });
  }

  writeFileSync(
    path.join(library, "package.json"),
    JSON.stringify({
      name: "some-library",
      version: "1.0.0",
      type: "module",
      files: ["dist"],
      exports,
      devDependencies: { "@priemskiyyy/mint": `file:${tarball}` },
    }),
  );
  writeFileSync(
    path.join(library, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: "preserve",
        moduleResolution: "bundler",
        target: "es2022",
        lib: ["es2022", "dom"],
        types: [],
        paths: { "src/*": ["./src/*"] },
      },
      include: ["src"],
    }),
  );

  // With pnpm, which keeps a package in a folder of its own.
  run("pnpm", ["install", "--offline", "--ignore-workspace"], library);

  for (const tool of ["tsdown", "typescript"]) {
    symlinkSync(
      path.join(workspace, "node_modules", tool),
      path.join(library, "node_modules", tool),
    );
  }

  run(path.join(workspace, "node_modules/.bin/tsdown"), [], library);

  const [packed] = JSON.parse(run("npm", ["pack", "--json"], library));
  const files = packed.files.map((file) => file.path);

  assert(files.includes("dist/mint/utils/mint.js"));
  assert(
    files.includes("dist/mint/LICENSE"),
    "Mint lies inside without its license",
  );
  assert(files.includes("dist/mint/types/Id.d.ts"));

  for (const file of files) {
    assert.doesNotMatch(file, /node_modules/);
    // The maps say where a file came from.
    assert(
      file.endsWith(".map") ||
        !readFileSync(path.join(library, file), "utf8").includes(
          'from "@priemskiyyy/mint',
        ),
      `${file} still wants Mint`,
    );
  }

  const app = path.join(library, "app");

  const install = (file) =>
    run("npm", ["install", "--offline", "--no-audit", "--no-fund", file], app);

  const compile = () =>
    run(path.join(workspace, "node_modules/.bin/tsc"), ["-p", "."], app);

  mkdirSync(app);
  writeFileSync(
    path.join(app, "package.json"),
    JSON.stringify({ name: "app", private: true, type: "module" }),
  );
  writeFileSync(
    path.join(app, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: "nodenext",
        target: "es2022",
        lib: ["es2022", "dom"],
        types: [],
        noEmit: true,
      },
    }),
  );
  install(path.join(library, packed.filename));
  assert.deepEqual(readdirSync(path.join(app, "node_modules")).toSorted(), [
    ".package-lock.json",
    "some-library",
  ]);
  writeFileSync(path.join(app, "app.ts"), LIBRARY_APP);
  compile();
  assert.equal(run("node", ["app.ts"], app), "taxes invalid\n");

  // The two copies have two types, and docs/libraries.md says so.
  install(tarball);
  writeFileSync(path.join(app, "slip.ts"), LIBRARY_SLIP);
  assert.throws(compile, /slip\.ts\(8,\d+\): error TS2345/);
};

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );

  const visit = (node) => {
    if (
      ts.isVariableStatement(node) &&
      EFFECT_BASE.test(node.getText(source))
    ) {
      return;
    }

    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

try {
  mkdirSync(artifacts, { recursive: true });
  rmSync(path.join(artifacts, "release"), { recursive: true, force: true });

  const tarballs = packages.map(({ directory, manifest }) => {
    const root = path.join(workspace, directory);

    run("pnpm", ["exec", "publint", "--strict", directory], workspace);

    const [packed] = JSON.parse(
      run(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", artifacts],
        root,
      ),
    );

    const files = packed.files.map((file) => file.path);

    for (const required of ["README.md", "LICENSE", ...listEntries(manifest)]) {
      assert(files.includes(required), `${manifest.name} ships no ${required}`);
    }

    assert.deepEqual(
      files.filter((file) =>
        /^src\/|\.(?:test|fixture|contracts)\.|\/contracts\//.test(file),
      ),
      [],
      `${manifest.name} ships files that nobody needs`,
    );

    for (const field of ["dependencies", "optionalDependencies"]) {
      assert.equal(manifest[field], undefined, `${manifest.name} has ${field}`);
    }

    // npm hands this on as it is, and then nobody can install it.
    for (const [peer, range] of Object.entries(
      manifest.peerDependencies ?? {},
    )) {
      assert(
        !range.startsWith("workspace:"),
        `${manifest.name} wants ${peer} from a workspace`,
      );
    }

    assert(
      manifest.scripts?.["lint:typescript"] !== undefined,
      `${manifest.name} has no lint:typescript, so nobody checks its types`,
    );

    for (const file of readdirSync(path.join(root, "dist"), {
      recursive: true,
    })) {
      const source = path.join(root, "dist", file);

      if (!/\.(?:js|d\.ts)$/.test(file)) {
        continue;
      }

      assert(
        !/from\s+["']src\//.test(readFileSync(source, "utf8")),
        `${file} kept the src alias`,
      );

      if (file.endsWith(".d.ts")) {
        verifyDeclaration(source);
      }
    }

    return path.join(artifacts, packed.filename);
  });

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run("npm", [
    "install",
    "--offline",
    "--legacy-peer-deps",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ]);

  for (const [name, peer] of PEERS) {
    const place = path.join(consumer, "node_modules", peer);

    mkdirSync(path.dirname(place), { recursive: true });
    symlinkSync(
      path.join(workspace, "packages", name, "node_modules", peer),
      place,
    );
  }

  writeFileSync(path.join(consumer, "app.ts"), APP);

  writeFileSync(
    path.join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        exactOptionalPropertyTypes: true,
        // Drizzle and Effect are not ours to check.
        skipLibCheck: true,
        declaration: true,
        outDir: "out",
        target: "es2022",
        module: "nodenext",
        lib: ["es2022", "dom"],
        types: [],
      },
    }),
  );

  for (const compiler of [
    "node_modules/.bin/tsc",
    "tools/typescript-7/node_modules/.bin/tsc",
  ]) {
    for (const [slip, code] of SLIPS) {
      writeFileSync(path.join(consumer, "slip.ts"), slip);
      assert.throws(
        () => run(path.join(workspace, compiler), ["-p", "."]),
        new RegExp(String.raw`slip\.ts\(3,\d+\): error ${code}`),
      );
    }

    rmSync(path.join(consumer, "slip.ts"));
    run(path.join(workspace, compiler), ["-p", "."]);

    // What a library publishes must not name a file inside of Mint.
    assert.doesNotMatch(
      readFileSync(path.join(consumer, "out/app.d.ts"), "utf8"),
      /dist/,
    );
  }

  // As it is, because Node takes the types away itself.
  assert.deepEqual(JSON.parse(run("node", ["app.ts"])), ANSWER);
  verifyCommand();
  verifyRules();

  const core = packages.findIndex(({ manifest }) =>
    manifest.name.endsWith("/mint"),
  );

  verifyBundled(tarballs[core]);

  const sizes = [];

  for (const [name, { code, limit }] of Object.entries(SIZES)) {
    const size = await measure(code);

    assert(size <= limit, `${name} has ${size} bytes, and ${limit} are enough`);
    sizes.push(`${name} ${(size / 1000).toFixed(2)} KB`);
  }

  for (const [index, { manifest }] of packages.entries()) {
    stage(manifest, tarballs[index]);
  }

  console.log(
    `${packages.length} packages: packed, installed, run and type-checked on TypeScript 6 and 7, and a library has Mint inside. ${sizes.join(", ")}`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
