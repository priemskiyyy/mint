import type { AnyIds } from "@priemskiyyy/mint";
import type { Io } from "src/types/Io";
import type { YourIds } from "src/types/YourIds";
import { CommandError } from "src/utils/CommandError";
import { isObject } from "src/utils/isObject";
import { loadModule } from "src/utils/loadModule";

const PLACES = ["src/ids.ts", "ids.ts"];

/** What was copied out of a mint has no `which` that works, and `inspect` says so. */
const isMint = (value: unknown): value is AnyIds =>
  isObject(value) && typeof Reflect.get(value, "which") === "function";

/** The mint of an app, or `undefined` when nobody named a file and there is none where it usually is. */
export const findIds = async (
  given: string | undefined,
  io: Io,
): Promise<YourIds | undefined> => {
  const file = given ?? PLACES.find((place) => io.read(place) !== undefined);

  if (file === undefined) {
    return undefined;
  }

  const found = Object.entries(await loadModule(file, io)).flatMap(
    ([name, value]) => {
      if (!isMint(value)) {
        return [];
      }

      return [{ ids: value, file, name }];
    },
  );

  const [first, second] = found;

  if (first === undefined) {
    throw new CommandError(
      `${file} exports no mint. It needs: export const ids = mint({ kinds: { folder: "fol" } })`,
    );
  }

  if (second === undefined) {
    return first;
  }

  const main = found.find(({ name }) => name === "ids");

  if (main === undefined) {
    throw new CommandError(
      `${file} exports more than one mint: ${found.map(({ name }) => name).join(", ")}. Call the one that is meant \`ids\`.`,
    );
  }

  return main;
};
