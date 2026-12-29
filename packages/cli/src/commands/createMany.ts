import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { listKinds } from "src/utils/listKinds";
import { loadIds } from "src/utils/loadIds";

export const createMany: Command = {
  words: ["kind"],
  options: ["runs", "ids"],
  says: "makes an ID, or as many as --runs says, one in a line",
  run: async ({ words: [name], options, io }) => {
    const { ids } = await loadIds(options.ids, io);

    const makers = listKinds(ids).flatMap(({ kind: { create, name } }) => {
      if (create === undefined) {
        return [];
      }

      return [{ name, create }];
    });

    const maker = makers.find((one) => one.name === name);

    if (maker === undefined) {
      throw new CommandError(
        `Which kind? We make ${makers.map((one) => one.name).join(", ")}.`,
      );
    }

    const { runs = 1 } = options;
    const made = Array.from({ length: runs }, () => maker.create());

    return { text: made.join("\n"), data: { kind: maker.name, ids: made } };
  },
};
