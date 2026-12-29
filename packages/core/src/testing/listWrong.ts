import { collectWrong } from "src/testing/internal/collectWrong";
import { readTarget } from "src/testing/internal/readTarget";
import type { AnyIds } from "src/types/AnyIds";
import type { ListWrongOptions } from "src/types/ListWrongOptions";
import type { Wrong } from "src/types/Wrong";

/**
 * What people, other services and other code send where an ID belongs, one by one. `attack` asks all of them at once, and this is for a test of each.
 *
 * @example
 * ```ts
 * test.each(listWrong({ ids, kind: "folder" }))("refuses $what", ({ value }) => {
 *   expect(open(value).status).toBe("notFound");
 * });
 * ```
 */
export const listWrong = <All extends AnyIds>({
  ids,
  kind,
  onlyText = false,
}: ListWrongOptions<All>): Wrong[] =>
  collectWrong(readTarget(ids, kind), onlyText);
