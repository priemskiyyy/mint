import type { AnyIds } from "@priemskiyyy/mint";
import { MintError } from "@priemskiyyy/mint";
import { Effect } from "effect";
import type { EffectMint } from "src/types/EffectMint";
import type { LooseIds } from "src/types/internal/LooseIds";
import { createIds } from "src/utils/internal/createIds";
import { createReader } from "src/utils/internal/createReader";
import { toEffect } from "src/utils/internal/toEffect";

/**
 * Your kinds in Effect. A wrong ID is an error with the tag `InvalidId`, and making one needs the service `Ids`.
 *
 * @example
 * ```ts
 * export const { folder, user, Ids } = effect(ids);
 *
 * const createFolder = Effect.gen(function* () {
 *   const id = yield* folder.create; // Id<"folder">
 *   const owner = yield* user.parse(body.owner); // Id<"user">, or InvalidId
 *
 *   return { id, owner };
 * });
 *
 * createFolder.pipe(Effect.provide(Ids.layer)); // the app
 * createFolder.pipe(Effect.provide(Ids.test())); // a test
 * ```
 */
export function effect<All extends AnyIds>(ids: All): EffectMint<All>;

export function effect(ids: LooseIds): object {
  if ("Ids" in ids) {
    throw new MintError(
      "name taken",
      "`Ids` is the service that makes IDs in Effect. Call the kind something else. Its prefix can stay.",
    );
  }

  const Ids = createIds(ids);

  const kinds = Object.entries(ids).flatMap(
    ([name, kind]): [string, object][] => {
      // Beside the kinds there are `which` and `either`.
      if (typeof kind === "function") {
        return [];
      }

      const reader = { ...kind, ...createReader(name, kind) };
      const { create, from } = kind;

      if (create === undefined || from === undefined) {
        return [[name, reader]];
      }

      const maker = {
        create: Effect.flatMap(Ids, (service) => service.create(name)),
        from: (uuid: string) => toEffect(name, from(uuid)),
      };

      return [[name, { ...reader, ...maker }]];
    },
  );

  return {
    ...Object.fromEntries(kinds),
    either: (...names: string[]) =>
      createReader(names.join(" or "), ids.either(...names)),
    Ids,
  };
}
