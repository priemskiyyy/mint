import type { Io } from "src/types/Io";
import { isObject } from "src/utils/isObject";

/** What a file of yours exports, by name. When it fails, the error says which file that was. */
export const loadModule = async (
  file: string,
  { load }: Pick<Io, "load">,
): Promise<{ [name: string]: unknown }> => {
  let loaded: unknown;

  try {
    loaded = await load(file);
  } catch (error) {
    throw new Error(`${file} could not be loaded.`, { cause: error });
  }

  if (!isObject(loaded)) {
    return {};
  }

  return { ...loaded };
};
