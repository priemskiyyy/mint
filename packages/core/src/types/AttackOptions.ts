import type { AnyIds } from "src/types/AnyIds";
import type { ListWrongOptions } from "src/types/ListWrongOptions";

/** Whom `attack` asks, and for which kind. */
export type AttackOptions<All extends AnyIds> = ListWrongOptions<All> & {
  /**
   * Gives the value to your code, and answers whether it was taken.
   *
   * @example
   * ```ts
   * takes: async (folder) => (await open(folder)).status === "ok"
   * ```
   */
  takes: (value: unknown) => boolean | Promise<boolean>;
};
