import type { Id } from "src/types/Id";
import type { Invalid } from "src/types/Invalid";
import type { StandardSchema } from "src/types/StandardSchema";

/**
 * An ID of one of a few kinds, such as the owner of a folder, who is a person or a team. It goes wherever a kind goes, also as a schema.
 *
 * @example
 * ```ts
 * const owner = ids.either("user", "team");
 * const parsed = owner.parse(body.owner);
 *
 * if (parsed.status === "ok" && parsed.kind === "team") {
 *   askTeam(parsed.id); // Id<"team">
 * }
 * ```
 */
export type Either<Name extends string> = {
  /** Like `parse` of a kind, and it says which one it is. */
  parse: (
    value: unknown,
  ) =>
    { [One in Name]: { status: "ok"; kind: One; id: Id<One> } }[Name] | Invalid;
  is: (value: unknown) => value is { [One in Name]: Id<One> }[Name];
  keys: (object: {
    [key: string]: unknown;
  }) => { [One in Name]: Id<One> }[Name][];
  "~standard": StandardSchema<{ [One in Name]: Id<One> }[Name], string>;
};
