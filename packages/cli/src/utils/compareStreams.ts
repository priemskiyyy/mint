import type { Lines } from "src/types/Lines";
import { compareText } from "src/utils/compareText";

type Head = { id: string; reader: AsyncIterator<string, unknown, unknown> };

/**
 * Reads the IDs of several processes side by side, and always takes the smallest one. The IDs of one process only grow, so two that are equal meet here, and nothing has to be kept.
 *
 * It also counts the milliseconds that two of them share. Without any, the processes ran one behind the other, and that proves nothing.
 */
export const compareStreams = async (
  streams: Lines[],
  readTime: (id: string) => number,
) => {
  const problems = new Set<string>();

  const readNext = async ({ id: before, reader }: Head): Promise<Head[]> => {
    const next = await reader.next();

    if (next.done === true) {
      return [];
    }

    const id = next.value;

    if (id <= before) {
      problems.add("an ID is not greater than the one before it");
    }

    return [{ id, reader }];
  };

  const waiting = await Promise.all(
    streams.map((stream) =>
      readNext({ id: "", reader: stream[Symbol.asyncIterator]() }),
    ),
  );

  let heads = waiting.flat();
  let last: (Head & { time: number }) | undefined;
  let sharedTime = -1;
  let made = 0;
  let shared = 0;

  for (;;) {
    const [first, ...others] = heads.toSorted((one, other) =>
      compareText(one.id, other.id),
    );

    if (first === undefined) {
      return { made, shared, problems: Array.from(problems) };
    }

    const time = readTime(first.id);

    if (first.id === last?.id && first.reader !== last.reader) {
      problems.add("two processes made the same ID");
    }

    if (
      time === last?.time &&
      first.reader !== last.reader &&
      time !== sharedTime
    ) {
      shared += 1;
      sharedTime = time;
    }

    made += 1;
    last = { ...first, time };
    heads = [...others, ...(await readNext(first))];
  }
};
