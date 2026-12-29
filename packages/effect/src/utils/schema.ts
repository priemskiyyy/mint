import type { AnyKind } from "@priemskiyyy/mint";
import { listPatterns } from "@priemskiyyy/mint/tools";
import type { IdCodec } from "src/types/IdCodec";
import { createCount } from "src/utils/internal/createCount";
import { createText } from "src/utils/internal/createText";

/**
 * An ID as a schema of Effect, for a `Schema.Struct`, an `HttpApi` or a queue. It decodes every old spelling, encodes the new one, and has its pattern in JSON Schema.
 *
 * @example
 * ```ts
 * const Folder = Schema.Struct({
 *   id: schema(ids.folder),
 *   owner: schema(ids.either("user", "team")),
 * });
 *
 * Schema.Record(schema(ids.user), Schema.String); // the keys, too
 * ```
 */
export function schema<One extends AnyKind>(kind: One): IdCodec<One>;

export function schema(kind: AnyKind): object {
  // Only a number is no text.
  if (listPatterns(kind, "output").length === 0) {
    return createCount(kind);
  }

  return createText(kind);
}
