import type { Id } from "src/types/Id";
import type { Parsed } from "src/types/Parsed";
import type { StandardSchema } from "src/types/StandardSchema";

/**
 * What every kind can do. The IDs of `foreign()` and `number()` are made by somebody else, so they can do nothing more.
 *
 * It is a Standard Schema itself, and goes anywhere a schema goes.
 */
export type Kind<
  Name extends string,
  Value extends number | string = string,
> = {
  /** As you call it in the code. */
  name: Name;
  /** What its IDs begin with, without the underscore of ours. Empty for `uuid()` and `number()`. */
  prefix: string;
  /** For everything from outside. It takes old spellings too, and answers with the new one. */
  parse: (value: unknown) => Parsed<Id<Name, Value>>;
  /** Whether it is one already. It changes nothing, so an old spelling and the text `"42"` are none. */
  is: (value: unknown) => value is Id<Name, Value>;
  /** `Object.keys`, with the kind that it loses. A key that is no ID of this kind is left out. */
  keys: (object: { [key: string]: unknown }) => Id<Name, Value>[];
  "~standard": StandardSchema<
    Id<Name, Value>,
    Value extends number ? number | string : string
  >;
};
