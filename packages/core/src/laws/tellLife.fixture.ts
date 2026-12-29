import { DEEDS } from "src/laws/DEEDS.fixture";
import type { Life } from "src/laws/Life.fixture";
import { START } from "src/laws/START.fixture";

const COUNTS = 4096;

/** The places that the IDs of a life have, by the rule alone: there is one line with 4096 places for each millisecond. A clock that goes on moves to its own millisecond, and any other one only to the next place. */
export const tellLife = ({ deeds }: Life) => {
  let clock = START.clock;
  let place = 0;

  return deeds.map((deed) => {
    const { by, makes } = DEEDS[deed];

    clock += by;

    for (let made = 0; made < makes; made += 1) {
      place = Math.max(
        place + 1,
        clock > Math.floor(place / COUNTS) ? clock * COUNTS + START.count : 0,
      );
    }

    return place;
  });
};
