import type { Declarations } from "src/types/Declarations";
import type { Ids } from "src/types/Ids";
import type { Checked } from "src/types/internal/Checked";
import type { MintOptions } from "src/types/MintOptions";
import { OPTIONS } from "src/utils/constants/OPTIONS";
import { checkShapes } from "src/utils/internal/checkShapes";
import { createEither } from "src/utils/internal/createEither";
import { createKind } from "src/utils/internal/createKind";
import { createSource } from "src/utils/internal/createSource";
import { createWhich } from "src/utils/internal/createWhich";
import { fillFromPlatform } from "src/utils/internal/fillFromPlatform";
import { readShape } from "src/utils/internal/readShape";

/**
 * IDs that cannot be mixed up. Write it once, in one file, and give it every kind of your app.
 *
 * @example
 * ```ts
 * export const ids = mint({ kinds: { user: "usr", folder: "fol" } });
 *
 * const folder = ids.folder.create(); // "fol_01h2xcejqtf2nbrexx3vqjhp41"
 * ```
 */
export function mint<const Kinds extends Declarations>(
  options: MintOptions<Kinds> & { kinds: Checked<Kinds> },
): Ids<Kinds>;

export function mint({
  kinds,
  now = () => Date.now(),
  random = fillFromPlatform,
}: MintOptions): object {
  const shapes = Object.entries(kinds).map(([name, declared]) =>
    readShape(name, declared),
  );

  checkShapes(shapes);

  const next = createSource({ now, random });

  const made = shapes.map((shape) => ({
    shape,
    kind: createKind(shape, next),
  }));

  const ids = {
    ...Object.fromEntries(made.map(({ kind }) => [kind.name, kind])),
    which: createWhich(made),
    either: createEither(made),
  };

  // Not enumerable, so whoever walks over the kinds meets only kinds.
  Object.defineProperty(ids, OPTIONS, { value: { kinds, now, random } });

  return ids;
}
