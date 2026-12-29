import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { count } from "src/utils/count";
import { createFinder } from "src/utils/createFinder";
import { formatTable } from "src/utils/formatTable";
import { listKinds } from "src/utils/listKinds";
import { loadIds } from "src/utils/loadIds";

/** Nobody reads more of them, and the first ones say enough. */
const SHOWN = 20;

type Seen = Map<string, { all: number; old: number }>;

const add = (
  seen: Seen,
  { kinds, isOld }: { kinds: string[]; isOld: boolean },
) => {
  for (const kind of kinds) {
    const { all, old } = seen.get(kind) ?? { all: 0, old: 0 };

    seen.set(kind, { all: all + 1, old: old + (isOld ? 1 : 0) });
  }
};

export const scanText: Command = {
  words: ["file"],
  options: ["ids"],
  says: 'counts the IDs with a prefix in a text such as a log, and shows those that are cut off. "-" is what comes in',
  run: async ({ words: [file], options, io }) => {
    if (file === undefined) {
      throw new CommandError('Which file? "-" is what comes in.');
    }

    const { ids } = await loadIds(options.ids, io);
    const find = createFinder(listKinds(ids));
    const seen: Seen = new Map();
    const problems: string[] = [];
    let broken = 0;
    let line = 0;

    for await (const text of io.readLines(file)) {
      line += 1;

      for (const found of find(text)) {
        const { explained } = found;

        if (explained.status === "invalid") {
          broken += 1;
          problems.push(`line ${line}: ${found.text}\n${explained.problem}`);
          problems.splice(SHOWN);
          continue;
        }

        add(seen, explained);
      }
    }

    if (broken > SHOWN) {
      problems.push(`and ${count(broken - SHOWN, "other")} like these`);
    }

    const rows = Array.from(seen, ([kind, { all, old }]): [string, string] => [
      kind,
      old === 0
        ? count(all, "ID")
        : `${count(all, "ID")}, ${old} in an old spelling`,
    ]);

    const found =
      rows.length === 0
        ? "No ID with a prefix is in there."
        : formatTable(rows);

    return {
      text: `Read ${count(line, "line")}.\n\n${found}`,
      data: { lines: line, kinds: Object.fromEntries(seen), broken },
      problems,
    };
  },
};
