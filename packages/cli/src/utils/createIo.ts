import { spawn } from "node:child_process";
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";
import { text } from "node:stream/consumers";
import { pathToFileURL } from "node:url";
import type { Io } from "src/types/Io";
import { CommandError } from "src/utils/CommandError";

type Process = {
  stdin: Readable;
  stdout: Writable;
  stderr: Writable;
  env: { [name: string]: string | undefined };
  /** The file of this command itself. */
  script: string;
};

const isMissing = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "ENOENT";

/** Everything outside of the command, as it is seen from this folder. */
export const createIo = (
  folder: string,
  { stdin, stdout, stderr, env, script }: Process,
): Io => ({
  isCi: env["CI"] !== undefined && env["CI"] !== "" && env["CI"] !== "false",
  out: (said) => {
    stdout.write(`${said}\n`);
  },
  err: (said) => {
    stderr.write(`${said}\n`);
  },
  load: async (file) => {
    const loaded: unknown = await import(
      pathToFileURL(path.resolve(folder, file)).href
    );

    return loaded;
  },
  read: (file) => {
    try {
      return readFileSync(path.resolve(folder, file), "utf8");
    } catch (error) {
      if (isMissing(error)) {
        return undefined;
      }

      throw error;
    }
  },
  write: (file, content) => {
    writeFileSync(path.resolve(folder, file), content);
  },
  readLines: async function* (file): AsyncGenerator<string, void, unknown> {
    const input =
      file === "-" ? stdin : createReadStream(path.resolve(folder, file));

    try {
      yield* createInterface({ input, crlfDelay: Infinity });
    } catch (error) {
      if (isMissing(error)) {
        throw new CommandError(`There is no file ${file}.`);
      }

      throw error;
    }
  },
  start: async function* (words): AsyncGenerator<string, void, unknown> {
    const child = spawn(process.execPath, [script, ...words], {
      cwd: folder,
      stdio: ["ignore", "pipe", "pipe"],
    });

    const ended = new Promise<number | null>((resolve, reject) => {
      child.on("error", reject);
      child.on("close", resolve);
    });

    const said = text(child.stderr);

    yield* createInterface({ input: child.stdout, crlfDelay: Infinity });

    if ((await ended) !== 0) {
      throw new Error(`One of the processes failed.\n\n${await said}`);
    }
  },
});
