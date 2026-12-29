import path from "node:path";
import ts from "typescript";
import { workspace } from "./packages.mjs";

// How much the compiler has to do for an app with many kinds. The types look at every kind beside all the others, and a small change can turn that into work for the square of them: it once took 3 million steps in place of 270,000, and nobody sees that in a test with five kinds.
//
//   pnpm test:scale

const KINDS = 300;
const MOST = 400_000;

const letters = "abcdefghijklmnopqrstuvwxyz";

const write = (number) =>
  [number % 26, Math.floor(number / 26) % 26, Math.floor(number / 676)]
    .map((place) => letters[place])
    .join("");

const declare = (number) => {
  const prefix = write(number);

  if (number % 10 === 0) {
    return `foreign("${prefix}-")`;
  }

  if (number % 10 === 5) {
    return `{ prefix: "${prefix}", was: ["${prefix}_old"] }`;
  }

  return `"${prefix}"`;
};

const names = Array.from({ length: KINDS }, (_, at) => at);

const source = [
  'import { foreign, mint } from "src/index";',
  "export const ids = mint({ kinds: {",
  ...names.map((at) => `  kind${at}: ${declare(at)},`),
  "} });",
  ...names.map((at) => `ids.kind${at}.parse("");`),
  'export const found = ids.which("");',
  'if (found.status === "ok" && found.kind === "kind7") { found.id.trim(); }',
].join("\n");

const root = path.join(workspace, "packages/core");
const file = path.join(root, "src/scale.ts");

const { config } = ts.readConfigFile(
  path.join(root, "tsconfig.json"),
  ts.sys.readFile,
);

const { options } = ts.parseJsonConfigFileContent(config, ts.sys, root);
const host = ts.createCompilerHost(options);
const { fileExists, getSourceFile } = host;

host.fileExists = (name) => name === file || fileExists.call(host, name);

host.getSourceFile = (name, language) => {
  if (name === file) {
    return ts.createSourceFile(name, source, language);
  }

  return getSourceFile.call(host, name, language);
};

const program = ts.createProgram({ rootNames: [file], options, host });
const [problem] = ts.getPreEmitDiagnostics(program);

if (problem !== undefined) {
  console.error(ts.flattenDiagnosticMessageText(problem.messageText, "\n"));
  process.exit(1);
}

const steps = program.getInstantiationCount();

if (steps > MOST) {
  console.error(
    `${KINDS} kinds take the compiler ${steps} steps, and ${MOST} are allowed.`,
  );
  process.exit(1);
}

console.log(`${KINDS} kinds take the compiler ${steps} steps.`);
