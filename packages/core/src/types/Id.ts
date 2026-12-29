declare const kind: unique symbol;

/**
 * The ID of one kind of thing. An ID of another kind does not fit, and neither does any other text.
 *
 * It is an ordinary text at runtime, so JSON, a database and a URL take it as it is.
 *
 * @example
 * ```ts
 * const share = (input: { folder: Id<"folder">; user: Id<"user"> }) => {};
 * ```
 */
export type Id<
  Name extends string,
  Value extends number | string = string,
> = Value & { [kind]: Name };
