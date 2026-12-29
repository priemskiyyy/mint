import { createBitCounter } from "src/testing/internal/createBitCounter";
import { listMakers } from "src/testing/internal/listMakers";
import type { AnyIds } from "src/types/AnyIds";
import type { Maker } from "src/types/internal/Maker";
import type { StressOptions } from "src/types/StressOptions";
import { toDigits } from "src/utils/internal/toDigits";

/** Behind the time, the version, the counter and the variant. */
const DRAWN = 17;

/** An answer in one word that two of them can be compared by. */
const write = (value: unknown) => JSON.stringify(value);

const listMistakes = (ids: AnyIds, kind: Maker, id: string, uuid: string) => {
  const mistakes: string[] = [];
  const good = write({ status: "ok", id });

  if (!kind.is(id) || write(kind.parse(id)) !== good) {
    mistakes.push(`${kind.name} refuses an id that it made`);
  }

  if (write(kind.from(uuid)) !== good) {
    mistakes.push(`${kind.name} loses an id on its way to a uuid and back`);
  }

  if (
    kind.prefix !== "" &&
    write(ids.which(id)) !== write({ status: "ok", kind: kind.name, id })
  ) {
    mistakes.push(`\`which\` does not know an id of ${kind.name}`);
  }

  return mistakes;
};

/**
 * Makes many IDs with the real clock and the real random numbers of this platform, and says what is wrong with them. Nothing is wrong when the list is empty.
 *
 * It is for a new platform, such as a phone or a worker, and for a `random` or a `now` of your own.
 *
 * @example
 * ```ts
 * expect(await stress({ ids })).toEqual([]);
 * ```
 */
export const stress = async ({
  ids,
  runs = 100_000,
}: StressOptions): Promise<string[]> => {
  const makers = listMakers(ids);

  if (makers.length === 0) {
    throw new TypeError(
      "Mint: there is no kind here whose IDs we make, so there is nothing to test.",
    );
  }

  const problems = new Set<string>();
  const drawn = new Set<string>();
  const bits = createBitCounter();
  let before = "";

  const make = (kind: Maker) => {
    const id = kind.create();
    const uuid = kind.uuid(id);
    const digits = toDigits(uuid);
    const tail = digits.slice(DRAWN);

    // Whatever grows never repeats.
    if (uuid <= before) {
      problems.add("an id is not greater than the one before it");
    }

    // Two of 60 drawn bits are not the same, with less than a million of them.
    if (drawn.has(tail)) {
      problems.add("the random numbers repeat");
    }

    listMistakes(ids, kind, id, uuid).forEach((one) => problems.add(one));
    drawn.add(tail);
    bits.add(digits);
    before = uuid;
  };

  for (let made = 0; made < runs; made += makers.length) {
    makers.forEach(make);
  }

  if (bits.listStuck().length > 0) {
    problems.add(
      `the random numbers are not random: ${bits.listStuck().length} of 62 bits are set too often or too seldom`,
    );
  }

  return Array.from(problems);
};
