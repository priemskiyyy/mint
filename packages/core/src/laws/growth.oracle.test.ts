import { differs, oracleProperty, pass } from "@tanstack/oracles";
import { mint } from "src/index";
import type { Life } from "src/laws/Life.fixture";
import { listLives } from "src/laws/listLives.fixture";
import { liveLife } from "src/laws/liveLife.fixture";
import { tellLife } from "src/laws/tellLife.fixture";
import { listMakers } from "src/testing/internal/listMakers";

const law =
  "the IDs of one process only grow, whatever the clock does, across all kinds";

const label = ({ deeds }: Life) => deeds.join(", ");

oracleProperty<Life, number[]>({
  id: "the IDs of one process",
  law: {
    statement: law,
    authority: "docs/index.md, promise 3; RFC 9562, 6.2",
    limits:
      "One process. Two of them know nothing of each other, and only their random bits keep them apart. `mint stress` asks that.",
  },
  owns: ["../utils/internal/createSource.ts"],
  histories: {
    enumerated: listLives(3),
    states: [
      "stands still",
      "ticks",
      "jumps",
      "slips back",
      "loses a day",
      "is busy",
    ],
  },
  label,
  model: tellLife,
  driver: liveLife(),
  check: (_, observations, expected) => {
    const places = observations.flatMap(({ checkpoint, value }) => {
      if (checkpoint !== "place") {
        return [];
      }

      return [value];
    });

    const shrinks = observations.filter(
      ({ checkpoint, value }) => checkpoint === "grows" && value !== true,
    );

    return (
      differs("grows", law, shrinks, []) ??
      differs("place", law, places, expected) ??
      pass
    );
  },
  calibrations: [
    {
      name: "every kind counts for itself",
      law,
      history: { enumerated: label({ deeds: ["stands still", "is busy"] }) },
      driver: liveLife((options) =>
        ["a", "b", "c", "d"].flatMap((prefix) =>
          listMakers(mint({ kinds: { [prefix]: prefix }, ...options })),
        ),
      ),
    },
    {
      name: "the clock is only read once",
      law,
      history: { enumerated: label({ deeds: ["ticks"] }) },
      driver: liveLife(({ now, ...options }) => {
        const first = now?.() ?? 0;

        return listMakers(
          mint({
            kinds: { a: "a", b: "b" },
            now: () => first - 1,
            ...options,
          }),
        );
      }),
    },
  ],
});
