import type { Options } from "src/types/Options";

/** What somebody typed behind `mint`, still without a meaning. */
export type Order = {
  name: string | undefined;
  words: string[];
  options: Options;
  /** The options that somebody really typed. */
  typed: string[];
  isJson: boolean;
  isHelp: boolean;
};
