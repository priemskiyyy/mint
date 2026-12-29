import type { Io } from "src/types/Io";

type Given = {
  /** What the files export. */
  modules?: { [file: string]: unknown };
  files?: { [file: string]: string };
  isCi?: boolean;
  start?: Io["start"];
};

/** An outside of the command that a test can look into. */
export const createFakeIo = ({
  modules = {},
  files = {},
  isCi = false,
  start = () => {
    throw new Error("Nobody expected another process.");
  },
}: Given = {}) => {
  const out: string[] = [];
  const err: string[] = [];
  const written = new Map(Object.entries(files));

  const io: Io = {
    isCi,
    start,
    out: (text) => {
      out.push(text);
    },
    err: (text) => {
      err.push(text);
    },
    load: (file) => {
      if (!Object.hasOwn(modules, file)) {
        return Promise.reject(new Error(`Cannot find ${file}`));
      }

      return Promise.resolve(modules[file]);
    },
    read: (file) => {
      if (Object.hasOwn(modules, file)) {
        return "a module";
      }

      return written.get(file);
    },
    write: (file, text) => {
      written.set(file, text);
    },
    readLines: async function* (file) {
      yield* await Promise.resolve((written.get(file) ?? "").split("\n"));
    },
  };

  return { io, out, err, files: written };
};
