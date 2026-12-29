import type { AnyIds } from "@priemskiyyy/mint";
import type { OwnName } from "@priemskiyyy/mint/tools";
import type { Effect } from "effect";

/** What the service `Ids` can do: make an ID of a kind. */
export type MakeIds<All extends AnyIds> = {
  create: <Name extends OwnName<All>>(
    name: Name,
  ) => Effect.Effect<
    All[Name] extends { create: () => infer One } ? One : never
  >;
};
