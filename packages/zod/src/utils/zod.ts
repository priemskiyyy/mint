import type { AnyKind } from "@priemskiyyy/mint";
import { listPatterns } from "@priemskiyyy/mint/tools";
import type { ZodId } from "src/types/ZodId";
import { z } from "zod";

const toExpression = (patterns: string[]) => new RegExp(patterns.join("|"));

/**
 * An ID as a schema of Zod, with its pattern in JSON Schema. Whatever takes a Standard Schema takes the kind itself, so this is for a `z.object` and for tools that want Zod.
 *
 * @example
 * ```ts
 * const Folder = z.object({
 *   id: zod(ids.folder),
 *   owner: zod(ids.either("user", "team")),
 * });
 *
 * z.record(zod(ids.user), z.string()); // the keys, too
 * ```
 */
export function zod<One extends AnyKind>(kind: One): ZodId<One>;

export function zod(kind: AnyKind): object {
  const { validate } = kind["~standard"];
  const input = toExpression(listPatterns(kind, "input"));
  const output = listPatterns(kind, "output");

  const error = ({ input: value }: { input?: unknown }) =>
    validate(value).issues?.[0]?.message;

  // Only a number is no text.
  if (output.length === 0) {
    const count = z
      .int({ error, abort: true })
      .min(0, { error, abort: true })
      // The kind has the last word, because -0 is no less than 0.
      .refine(kind.is, { error });

    // An address holds the text of a number.
    const digits = z.string().regex(input, { error });

    return z.codec(z.union([count, digits], { error }), count, {
      decode: Number,
      encode: (id) => id,
    });
  }

  return z.codec(
    z.string({ error }).regex(input, { error }),
    z.string().regex(toExpression(output), { error }),
    {
      decode: (value) => {
        // A wrong one never gets here, because the pattern has refused it.
        const read = { value, ...validate(value) };

        return `${read.value}`;
      },
      encode: (id) => id,
    },
  );
}
