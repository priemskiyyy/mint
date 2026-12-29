import { MintError } from "src/errors/MintError";
import type { MintOptions } from "src/types/MintOptions";
import { LAST_TIME } from "src/utils/constants/LAST_TIME";
import { toTime } from "src/utils/internal/toTime";

// 12 bits count within a millisecond, as RFC 9562 allows it.
const COUNTS = 2 ** 12;

/** Gives the 32 digits of a new UUID of version 7. There is one source for all kinds, so the IDs of a process grow whatever they are of. */
export const createSource = ({
  now,
  random,
}: Required<Pick<MintOptions, "now" | "random">>) => {
  let time = -1;
  let count = 0;
  let before = "";

  const draw = () => {
    const bytes = new Uint8Array(16);

    random(bytes);

    const drawn = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");

    // Good ones never give 128 equal bits twice, so nobody filled the bytes, or always in the same way.
    if (drawn === before || /^0+$/.test(drawn)) {
      throw new MintError(
        "broken random",
        "`random` gave the same bytes twice, or only zeros. It has to fill the array that it gets before it returns, as `crypto.getRandomValues` does.",
      );
    }

    before = drawn;

    return drawn;
  };

  const move = (clock: number, drawn: string) => {
    if (clock > time) {
      time = clock;
      // The upper half stays free to count in.
      count = Number.parseInt(drawn.slice(0, 3), 16) % (COUNTS / 2);

      return;
    }

    // The clock stands still or went back, and an ID never does.
    count += 1;

    if (count === COUNTS) {
      time += 1;
      count = 0;
    }
  };

  return () => {
    const drawn = draw();
    const moment = now();

    // To compare is not enough: `null` counts as 0 then, and that is the year 1970.
    if (!Number.isFinite(moment) || moment < 0 || moment > LAST_TIME) {
      throw new MintError(
        "broken clock",
        `the clock says ${moment}. \`now\` has to give the milliseconds since 1970, such as Date.now().`,
      );
    }

    move(Math.floor(moment), drawn);

    if (time > LAST_TIME) {
      throw new MintError(
        "broken clock",
        "the clock stands at the last moment that 48 bits can hold, and every ID of it is made. `now` has to give the milliseconds since 1970, such as Date.now().",
      );
    }

    const counted = count.toString(16).padStart(3, "0");

    // The first two bits are the variant of every UUID, and the other two are drawn.
    const variant = (8 + (Number.parseInt(drawn.charAt(16), 16) % 4)).toString(
      16,
    );

    return `${toTime(time)}7${counted}${variant}${drawn.slice(17)}`;
  };
};
