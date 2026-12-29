import type { Io } from "src/types/Io";
import { CommandError } from "src/utils/CommandError";
import { findIds } from "src/utils/findIds";

/** The mint of an app. It throws, with a hint, when there is none. */
export const loadIds = async (given: string | undefined, io: Io) => {
  const yours = await findIds(given, io);

  if (yours === undefined) {
    throw new CommandError(
      "Where are your kinds? There is no src/ids.ts and no ids.ts here, so write --ids and the file that exports your mint.",
    );
  }

  return yours;
};
