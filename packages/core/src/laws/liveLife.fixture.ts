import { hex, mint, uuid } from "src/index";
import type { Declarations } from "src/index";
import { DEEDS } from "src/laws/DEEDS.fixture";
import type { Life } from "src/laws/Life.fixture";
import { START } from "src/laws/START.fixture";
import { listMakers } from "src/testing/internal/listMakers";
import type { Maker } from "src/types/internal/Maker";
import type { MintOptions } from "src/types/MintOptions";

const KINDS = {
  short: "sho",
  long: hex("lon"),
  bare: uuid(),
  moved: { prefix: "mov", was: ["old"] },
} satisfies Declarations;

type Make = (options: Omit<MintOptions, "kinds">) => Maker[];

/** Where an ID stands on the line of `tellLife`. */
const toPlace = (uuid: string) =>
  Number.parseInt(uuid.replace("-", "").slice(0, 12), 16) * 4096 +
  Number.parseInt(uuid.slice(15, 18), 16);

/** Makes real IDs while the clock does what it wants, and tells where they stand. `make` plants a mistake. */
export const liveLife =
  (make: Make = (options) => listMakers(mint({ kinds: KINDS, ...options }))) =>
  ({ deeds }: Life, observe: (checkpoint: string, value: unknown) => void) => {
    let clock = START.clock;
    let drawn = 0;

    const kinds = make({
      now: () => clock,
      // The upper half of the counter is not for a start, so the first bit does not count.
      random: (bytes) => {
        drawn += 1;
        bytes.fill(drawn % 256);
        bytes.set([0xff, 0xe0, drawn % 251]);
      },
    });

    let before = "";
    let turn = 0;

    const create = () => {
      // Each kind in its turn, because they all count together.
      const kind = kinds.at(turn % kinds.length);
      const uuid = kind?.uuid(kind.create()) ?? "";

      observe("grows", uuid > before);
      before = uuid;
      turn += 1;
    };

    for (const deed of deeds) {
      const { by, makes } = DEEDS[deed];

      observe("reach", deed);
      clock += by;
      Array.from({ length: makes }).forEach(create);
      observe("place", toPlace(before));
    }
  };
