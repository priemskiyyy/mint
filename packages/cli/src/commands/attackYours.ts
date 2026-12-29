import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { count } from "src/utils/count";
import { loadModule } from "src/utils/loadModule";

const HINT =
  'It needs: export const open = () => attack({ ids, kind: "folder", takes: … })';

const isProblems = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((one: unknown) => typeof one === "string");

const isCallable = (value: unknown): value is () => unknown =>
  typeof value === "function";

const run = async (name: string, attack: unknown) => {
  // Also what somebody has started already: `export const open = attack(…)`.
  const answer: unknown = await (isCallable(attack) ? attack() : attack);

  if (!isProblems(answer)) {
    throw new CommandError(
      `"${name}" gives no list of problems, so it is no attack. ${HINT}`,
    );
  }

  return answer.map((problem) => `${name}: ${problem}`);
};

export const attackYours: Command = {
  words: ["file"],
  options: [],
  says: "runs every attack that the file exports, and says what your code took",
  run: async ({ words: [file], io }) => {
    if (file === undefined) {
      throw new CommandError(`Which file? ${HINT}`);
    }

    const attacks = Object.entries(await loadModule(file, io));

    if (attacks.length === 0) {
      throw new CommandError(`${file} exports no attack. ${HINT}`);
    }

    const problems: string[] = [];

    // One after the other, because two of them may ask the same server.
    for (const [name, attack] of attacks) {
      problems.push(...(await run(name, attack)));
    }

    const names = attacks.map(([name]) => name);

    return {
      text: `Ran ${count(names.length, "attack")}: ${names.join(", ")}.`,
      data: { attacks: names },
      problems,
    };
  },
};
