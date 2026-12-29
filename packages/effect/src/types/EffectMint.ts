import type { AnyIds, AnyKind, Either, KindName } from "@priemskiyyy/mint";
import type { EffectIds } from "src/types/EffectIds";
import type { EffectKind } from "src/types/EffectKind";
import type { EffectReader } from "src/types/EffectReader";
import type { NeedsIds } from "src/types/NeedsIds";

/** The names of the kinds that `which` can tell, as they have a prefix. */
type Findable<All extends AnyIds> = Extract<
  ReturnType<All["which"]>,
  { kind: string }
>["kind"] &
  keyof All;

/** What `effect()` gives: every kind of your mint, `either`, and the service that makes IDs. */
export type EffectMint<All extends AnyIds> = {
  [Name in KindName<All>]: All[Name] extends AnyKind
    ? EffectKind<All[Name], NeedsIds<All>>
    : never;
} & {
  /** One of a few kinds, such as an owner who is a person or a team. */
  either: <Name extends Findable<All>>(
    ...names: [Name, ...Name[]]
  ) => EffectReader<Either<Name>>;
  Ids: EffectIds<All>;
};
