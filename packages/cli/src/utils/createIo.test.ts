import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough, Readable } from "node:stream";
import { text } from "node:stream/consumers";
import type { Lines } from "src/types/Lines";
import { createIo } from "src/utils/createIo";
import { afterAll, describe, expect, test } from "vitest";

const folder = mkdtempSync(path.join(tmpdir(), "mint-io-"));

afterAll(() => {
  rmSync(folder, { recursive: true });
});

const script = path.join(folder, "script.mjs");

const open = (given: { stdin?: string; env?: NodeJS.ProcessEnv } = {}) => {
  const stdout = new PassThrough();
  const stderr = new PassThrough();

  const io = createIo(folder, {
    stdin: Readable.from([given.stdin ?? ""]),
    stdout,
    stderr,
    env: given.env ?? {},
    script,
  });

  return { io, stdout, stderr };
};

const collect = async (lines: Lines) => {
  const all: string[] = [];

  for await (const line of lines) {
    all.push(line);
  }

  return all;
};

test("each word goes to its place", async () => {
  const { io, stdout, stderr } = open();

  io.out("a report");
  io.err("a complaint");
  stdout.end();
  stderr.end();

  expect(await text(stdout)).toBe("a report\n");
  expect(await text(stderr)).toBe("a complaint\n");
});

test("files are read and written where the command runs", async () => {
  const { io } = open({ stdin: "one\r\ntwo" });

  expect(io.read("lock.json")).toBeUndefined();

  io.write("lock.json", "a\nb\n");

  expect(io.read("lock.json")).toBe("a\nb\n");
  expect(await collect(io.readLines("lock.json"))).toEqual(["a", "b"]);
  expect(await collect(io.readLines("-"))).toEqual(["one", "two"]);
  expect(() => io.read(".")).toThrow("EISDIR");
  await expect(collect(io.readLines("."))).rejects.toThrow("EISDIR");
  await expect(collect(io.readLines("gone.log"))).rejects.toThrow(
    "There is no file gone.log.",
  );
});

test("a module is found from the same folder", async () => {
  writeFileSync(path.join(folder, "ids.mjs"), "export const limit = 3;");

  expect(await open().io.load("ids.mjs")).toMatchObject({ limit: 3 });
});

describe("another process", () => {
  test("gives its lines", async () => {
    writeFileSync(
      script,
      "console.log(process.argv.slice(2).join('\\n')); console.error('a word');",
    );

    expect(await collect(open().io.start(["create", "folder"]))).toEqual([
      "create",
      "folder",
    ]);
  });

  test("says why it failed", async () => {
    writeFileSync(script, "throw new Error('no such kind');");

    await expect(collect(open().io.start([]))).rejects.toThrow("no such kind");
  });
});

test.each([
  [{}, false],
  [{ CI: "" }, false],
  [{ CI: "false" }, false],
  [{ CI: "true" }, true],
  [{ CI: "1" }, true],
])("with %j it knows whether it is a CI", (env, wanted) => {
  expect(open({ env }).io.isCi).toBe(wanted);
});
