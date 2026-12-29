import { COMMANDS } from "src/utils/COMMANDS";
import { OPTIONS } from "src/utils/OPTIONS";

const OUTRO = `--ids is the file that exports your \`mint({ kinds })\`. Without it, that is src/ids.ts or ids.ts.
--json answers for a program.

Exits with 0 when no problem was found, with 1 when there was one, and with 2 when it could not do it.`;

/** What there is to type, from the commands themselves. */
export const createUsage = () => {
  const lines = [...COMMANDS].map(([name, { words, options, says }]) => {
    const all = [
      name,
      ...words.map((word) => `<${word}>`),
      ...options.map((option) => `[${OPTIONS[option]}]`),
    ];

    return `  mint ${all.join(" ")}\n      ${says}\n`;
  });

  return ["Usage:", "", ...lines, OUTRO].join("\n");
};
