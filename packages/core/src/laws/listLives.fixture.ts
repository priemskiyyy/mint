import type { Deed, Life } from "src/laws/Life.fixture";

const DEEDS: Deed[] = [
  "stands still",
  "ticks",
  "jumps",
  "slips back",
  "loses a day",
  "is busy",
];

/** Every life with up to so many deeds. */
export const listLives = (most: number): Life[] => {
  let last: Deed[][] = [[]];

  return Array.from({ length: most }, () => {
    last = last.flatMap((deeds) => DEEDS.map((deed) => [...deeds, deed]));

    return last.map((deeds) => ({ deeds }));
  }).flat();
};
