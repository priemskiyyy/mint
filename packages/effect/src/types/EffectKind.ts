import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { Effect } from "effect";
import type { InvalidId } from "src/errors/InvalidId";
import type { EffectReader } from "src/types/EffectReader";

/** A kind in Effect. What can fail or needs the world is an effect, and the rest is as it was. */
export type EffectKind<One extends AnyKind, Needs> = EffectReader<One> &
  Omit<One, "create" | "from" | "parse"> &
  (One extends { create: () => string }
    ? {
        /** A new one. It asks `Ids`, so a test decides what it is. */
        create: Effect.Effect<IdOf<One>, never, Needs>;
        /** The way back from a UUID. It fails like `parse`. */
        from: (uuid: string) => Effect.Effect<IdOf<One>, InvalidId>;
      }
    : unknown);
