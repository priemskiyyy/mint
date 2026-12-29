import { stress } from "@priemskiyyy/mint/testing";
import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { compareStreams } from "src/utils/compareStreams";
import { count } from "src/utils/count";
import { listKinds } from "src/utils/listKinds";
import { loadIds } from "src/utils/loadIds";

const RUNS = 1_000_000;
const PROCESSES = 4;

export const stressProcesses: Command = {
  words: [],
  options: ["runs", "processes", "ids"],
  says: "makes many IDs in several processes at once, and looks for two that are equal",
  run: async ({ options, io }) => {
    const { ids, file } = await loadIds(options.ids, io);
    const { runs = RUNS, processes = PROCESSES } = options;

    // They all count together, so one kind stands for the others.
    const [maker] = listKinds(ids).flatMap(({ kind: { name, create, at } }) => {
      if (create === undefined || at === undefined) {
        return [];
      }

      return [{ name, at }];
    });

    if (maker === undefined) {
      throw new CommandError(
        `${file} has no kind whose IDs we make, so there is nothing to test.`,
      );
    }

    const each = Math.ceil(runs / processes);

    const words = ["create", maker.name, "--runs", `${each}`, "--ids", file];

    const { made, shared, problems } = await compareStreams(
      Array.from({ length: processes }, () => io.start(words)),
      (id) => maker.at(id).getTime(),
    );

    if (processes > 1 && shared === 0) {
      throw new CommandError(
        "The processes never made an ID in the same millisecond, so this says nothing. Give them more to do, with --runs.",
      );
    }

    const here = await stress({ ids, runs: each });

    return {
      text: `Made ${count(made, "ID")} in ${count(processes, "process")}. In ${count(shared, "millisecond")}, two of them worked at once.`,
      data: { made, processes, shared },
      problems: [...problems, ...here],
    };
  },
};
