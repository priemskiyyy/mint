import { collectWrong } from "src/testing/internal/collectWrong";
import { readTarget } from "src/testing/internal/readTarget";
import type { AnyIds } from "src/types/AnyIds";
import type { AttackOptions } from "src/types/AttackOptions";

/**
 * Asks your code with wrong IDs, and says which of them it took. Nothing is wrong when the list is empty.
 *
 * @example
 * ```ts
 * const problems = await attack({
 *   ids,
 *   kind: "folder",
 *   takes: async (folder) => (await open(folder)).status === "ok",
 * });
 *
 * expect(problems).toEqual([]); // or ["it takes an id of another kind"]
 * ```
 */
export const attack = async <All extends AnyIds>({
  ids,
  kind,
  takes,
  onlyText = false,
}: AttackOptions<All>): Promise<string[]> => {
  const target = readTarget(ids, kind);
  const problems: string[] = [];

  // Whoever refuses everything would pass all the others.
  if (!(await takes(target.kind.create()))) {
    problems.push("it refuses a good id");
  }

  for (const { what, value } of collectWrong(target, onlyText)) {
    // One after the other, because the code behind it may remember the last one.
    if (await takes(value)) {
      problems.push(`it takes ${what}`);
    }
  }

  return problems;
};
