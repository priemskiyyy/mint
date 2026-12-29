import { Schema } from "effect";

/**
 * This is no ID of that kind. It can cross a wire, so an `HttpApi` can answer with it.
 *
 * @example
 * ```ts
 * Effect.catchTag("InvalidId", ({ kind, because }) => sayNo(kind, because));
 * ```
 */
export class InvalidId extends Schema.TaggedError<InvalidId>()(
  "InvalidId",
  {
    /** The name of the kind that was asked for, or of several: `"user or team"`. */
    kind: Schema.String,
    because: Schema.Literals([
      "not a string",
      "not a number",
      "another kind",
      "broken",
    ]),
  },
  // Without it, an `HttpApi` would answer 500, and it was not the server that was wrong.
  { httpApiStatus: 400 },
) {
  override get message() {
    return `This is no ID of ${this.kind}: ${this.because}`;
  }
}
