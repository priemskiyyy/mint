import type { TestMintOptions } from "src/types/TestMintOptions";

const NOON = "2027-01-10T12:00:00Z";

/** The clock of a test. It stands still, apart from one that somebody moves. */
export const createClock = (now: TestMintOptions["now"] = NOON) => {
  if (typeof now === "function") {
    return now;
  }

  const time = new Date(now).getTime();

  return () => time;
};
