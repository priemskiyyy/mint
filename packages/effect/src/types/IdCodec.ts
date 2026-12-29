import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { InputOf } from "@priemskiyyy/mint/tools";
import type { Schema } from "effect";

/** What `Schema.Record` wants to know about its keys. It takes one kind, and no number and no `either`. */
type KeyOf<One extends AnyKind> = One extends { name: string }
  ? IdOf<One> extends string
    ? { "~type.make": IdOf<One>; Iso: IdOf<One> }
    : unknown
  : unknown;

/** An ID as a schema of Effect. It decodes every old spelling and encodes the new one. */
export type IdCodec<One extends AnyKind> = KeyOf<One> &
  Schema.Codec<IdOf<One>, InputOf<One>>;
