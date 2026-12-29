import { createMutations } from "src/testing/internal/createMutations";
import { createRandom } from "src/testing/internal/createRandom";
import { readTarget } from "src/testing/internal/readTarget";
import type { AnyIds } from "src/types/AnyIds";
import type { FuzzOptions } from "src/types/FuzzOptions";

/**
 * Changes good IDs in random places, and says where your code and Mint do not agree. `attack` knows the usual mistakes, and this one looks for the others.
 *
 * It names the shortest text of every mistake, and the same seed finds the same ones again.
 *
 * @example
 * ```ts
 * const problems = await fuzz({
 *   ids,
 *   kind: "folder",
 *   takes: (value) => /^fol_[0-9a-z]{26}$/.test(`${value}`),
 * });
 * // ['it takes an id with another letter in it: "fol_01mjzmwwm070r80000000000l1"']
 * ```
 */
export const fuzz = async <All extends AnyIds>({
  ids,
  kind: name,
  takes,
  runs = 1000,
  seed = 1,
}: FuzzOptions<All>): Promise<string[]> => {
  const { kind, others } = readTarget(ids, name, { seed });
  const mutations = createMutations(createRandom(seed), others);
  const found = new Map<string, string>();

  const ask = async (what: string, value: string) => {
    const isGood = kind.parse(value).status === "ok";

    if ((await takes(value)) === isGood) {
      return;
    }

    const problem = `it ${isGood ? "refuses" : "takes"} ${what}`;
    const known = found.get(problem);

    if (known === undefined || value.length < known.length) {
      found.set(problem, value);
    }
  };

  for (const { what, change } of mutations) {
    for (let run = 0; run < runs / mutations.length; run += 1) {
      await ask(what, change(kind.create()));
    }
  }

  return Array.from(
    found,
    ([problem, value]) => `${problem}: ${JSON.stringify(value)}`,
  );
};
