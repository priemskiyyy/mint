import type { Looks } from "src/types/Looks";
import { compareText } from "src/utils/compareText";

/** The text of the lock file. It is sorted, so that two branches rarely touch the same line. */
export const writeLock = (kinds: Looks) => {
  const sorted = Object.entries(kinds).toSorted(([one], [other]) =>
    compareText(one, other),
  );

  return `${JSON.stringify({ kinds: Object.fromEntries(sorted) }, null, 2)}\n`;
};
