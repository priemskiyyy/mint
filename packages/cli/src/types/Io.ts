import type { Lines } from "src/types/Lines";

/** What the command reads and writes, so that a test can stand in for the process. Every path may start where the command runs. */
export type Io = {
  out: (text: string) => void;
  err: (text: string) => void;
  /** What the module at this path exports. */
  load: (file: string) => Promise<unknown>;
  /** The text of a file, or `undefined` when there is none. */
  read: (file: string) => string | undefined;
  write: (file: string, text: string) => void;
  /** A file line by line, or what comes in when it is called "-". */
  readLines: (file: string) => Lines;
  /** Another process with this same command. It gives what that one prints, line by line, and throws when it fails. */
  start: (words: string[]) => Lines;
  /** Whether this is a CI, where nobody commits what is written. */
  isCi: boolean;
};
