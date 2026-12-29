import { MintError } from "src/errors/MintError";
import { createRandom } from "src/testing/internal/createRandom";
import { createClock } from "src/testing/internal/createClock";
import { listMakers } from "src/testing/internal/listMakers";
import { remint } from "src/tools/remint";
import type { AnyIds } from "src/types/AnyIds";
import type { Maker } from "src/types/internal/Maker";
import type { TestIds } from "src/types/TestIds";
import type { TestMintOptions } from "src/types/TestMintOptions";
import { toTime } from "src/utils/internal/toTime";
import { toUuid } from "src/utils/internal/toUuid";

const createMake =
  ({ from }: Pick<Maker, "from">, time: string) =>
  (count: number) => {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(
        `Mint: make(${count}) has to get a whole number from 0, such as make(1).`,
      );
    }

    const made = from(
      toUuid(`${time}70008${count.toString(16).padStart(15, "0")}`),
    );

    // A count of 53 bits always fits into the 60 that are free, so it is the time.
    if (made.status !== "ok") {
      throw new MintError(
        "broken clock",
        '`now` of this test is no moment that an ID can have. Give a Date, a text such as "2027-01-10T12:00:00Z", or a function that gives milliseconds.',
      );
    }

    return made.id;
  };

/**
 * The kinds of your app, with the same IDs in every run. Nothing of your app has to change for it.
 *
 * @example
 * ```ts
 * const test = createTestMint(ids);
 *
 * test.user.make(1); // always the same one
 * test.user.create(); // the next one, and the same next one in every run
 * ```
 */
export function createTestMint<All extends AnyIds>(
  ids: All,
  options?: TestMintOptions,
): TestIds<All>;

export function createTestMint(
  ids: AnyIds,
  options: TestMintOptions = {},
): object {
  const draw = createRandom(options.seed ?? 1);
  const now = createClock(options.now);

  const made = remint(ids, {
    now,
    random: (bytes) => {
      for (let at = 0; at < bytes.length; at += 1) {
        bytes[at] = draw(256);
      }
    },
  });

  const time = toTime(now());

  for (const kind of listMakers(made)) {
    Object.assign(kind, { make: createMake(kind, time) });
  }

  return made;
}
