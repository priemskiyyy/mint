import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { Effect } from "effect";
import type { InvalidId } from "src/errors/InvalidId";
import type { IdCodec } from "src/types/IdCodec";

/** What every kind can do in Effect, and also one of a few kinds. */
export type EffectReader<One extends AnyKind> = {
  /** For a `Schema.Struct`, an `HttpApi`, a queue. */
  schema: IdCodec<One>;
  /** For everything from outside. It takes old spellings too, and gives the new one. */
  parse: (value: unknown) => Effect.Effect<IdOf<One>, InvalidId>;
};
