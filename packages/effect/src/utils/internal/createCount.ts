import type { AnyKind } from "@priemskiyyy/mint";
import { Schema, SchemaGetter } from "effect";
import { createDecode } from "src/utils/internal/createDecode";
import { createRead } from "src/utils/internal/createRead";
import { createToday } from "src/utils/internal/createToday";

/** An ID that a database counts. An address holds it as text, so both are taken. */
export const createCount = (kind: AnyKind) => {
  const { "~standard": standard } = kind;
  const isRead = createRead(standard);
  const decode = createDecode(standard, Number);

  // An `HttpApi` would read an address with `Number`, and that takes "042" and "1e3" too.
  const digits = Schema.declare(
    (value): value is number => typeof value === "number",
    {
      expected: "number",
      toCodecJson: () =>
        Schema.link<number>()(Schema.Finite, {
          decode: SchemaGetter.passthrough(),
          encode: SchemaGetter.passthrough(),
        }),
      toCodecStringTree: () =>
        Schema.link<number>()(Schema.String, {
          decode,
          encode: SchemaGetter.transform((id) => `${id}`),
        }),
    },
  );

  const count = Schema.Number.check(
    // A property test would not find one by trying.
    Schema.isBetween({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER }),
    Schema.isInt(),
    createToday(kind),
  );

  return Schema.Union([digits, Schema.String])
    .check(isRead)
    .pipe(
      Schema.decodeTo(count, {
        decode,
        encode: SchemaGetter.passthroughSupertype(),
      }),
    );
};
