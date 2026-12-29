import type { AnyKind } from "@priemskiyyy/mint";
import { listPatterns } from "@priemskiyyy/mint/tools";
import { Schema, SchemaGetter } from "effect";
import { createDecode } from "src/utils/internal/createDecode";
import { createRead } from "src/utils/internal/createRead";
import { createToday } from "src/utils/internal/createToday";

/** An ID that is a text. */
export const createText = (kind: AnyKind) => {
  const { "~standard": standard } = kind;
  const isToday = createToday(kind);

  // A property test would not find an ID by trying.
  const [text = Schema.String, ...others] = listPatterns(kind, "output").map(
    (source) =>
      Schema.String.check(
        Schema.makeFilter(() => undefined, {
          arbitraryConstraint: { patterns: [{ source, flags: "" }] },
        }),
      ),
  );

  const read = Schema.String.check(createRead(standard));

  const getters = {
    decode: createDecode(standard, (id) => `${id}`),
    encode: SchemaGetter.passthrough<string>(),
  };

  if (others.length === 0) {
    return read.pipe(Schema.decodeTo(text.check(isToday), getters));
  }

  // One text for each kind of an `either`. Out of a single one, Effect would draw the length first, and then only the kind with the shortest IDs fits.
  const some = Schema.declare(
    (value): value is string => typeof value === "string",
    {
      expected: "string",
      toCodecArbitrary: () =>
        Schema.link<string>()(Schema.Union([text, ...others]), {
          decode: SchemaGetter.passthrough(),
          encode: SchemaGetter.passthrough(),
        }),
    },
  );

  return read.pipe(Schema.decodeTo(some.check(isToday), getters));
};
