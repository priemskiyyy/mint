import type { Command } from "src/types/Command";
import type { Looks } from "src/types/Looks";
import { count } from "src/utils/count";
import { listKinds } from "src/utils/listKinds";
import { listLost } from "src/utils/listLost";
import { loadIds } from "src/utils/loadIds";
import { LOCK } from "src/utils/LOCK";
import { readLock } from "src/utils/readLock";
import { writeLock } from "src/utils/writeLock";

export const checkLooks: Command = {
  words: [],
  options: ["frozen", "ids"],
  says: `compares your kinds with ${LOCK}, so that no prefix gets lost while rows still have it`,
  run: async ({ options, io }) => {
    const { ids, file } = await loadIds(options.ids, io);

    const now: Looks = Object.fromEntries(
      listKinds(ids).map(({ declared: { name, form, prefix, was } }) => [
        name,
        [{ form, prefix }, ...was],
      ]),
    );

    const text = io.read(LOCK);
    const before = text === undefined ? {} : readLock(text);
    const next = writeLock(now);
    const problems = listLost(before, now);

    // By what it says and not by its text, because Prettier may have been there.
    const isNew = problems.length === 0 && writeLock(before) !== next;

    // Nobody commits what a CI writes, so the next one would not know it either.
    if (isNew && (options.frozen || io.isCi)) {
      problems.push(
        `${LOCK} does not know the kinds of today. Run \`mint check\` on your computer, and commit it.`,
      );
    }

    const isWritten = isNew && problems.length === 0;

    if (isWritten) {
      io.write(LOCK, next);
    }

    const kinds = `${count(Object.keys(now).length, "kind")} of ${file}`;
    const data = { kinds: now };

    if (text !== undefined) {
      return {
        text: `Compared ${kinds} with ${LOCK}.${isWritten ? " It is changed, so commit it." : ""}`,
        data,
        problems,
      };
    }

    if (isWritten) {
      return {
        text: `Wrote the ${kinds} into ${LOCK}, so commit it. There was none to compare them with: a prefix that got lost before today has to go into \`was\` by hand.`,
        data,
      };
    }

    return {
      text: `There is no ${LOCK} to compare the ${kinds} with.`,
      data,
      problems,
    };
  },
};
