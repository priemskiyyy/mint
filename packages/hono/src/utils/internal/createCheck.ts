import type { AnyKind } from "@priemskiyyy/mint";
import type { Context, Env, Next } from "hono";
import type { BadId } from "src/types/BadId";
import type { Answer } from "src/types/internal/Answer";
import type { Kinds } from "src/types/internal/Kinds";
import type { Target } from "src/types/internal/Target";
import { checkRoute } from "src/utils/internal/checkRoute";
import { readValue } from "src/utils/internal/readValue";

type CheckOptions = {
  target: Target;
  isOptional: boolean;
  refuse: (
    context: Context<Env, string>,
    wrong: Omit<BadId, "status">,
  ) => Answer | Promise<Answer>;
};

/** A request that another check may have looked at before. If none did, spreading what is there does nothing. */
type CheckedContext = Context<
  Env,
  string,
  { out: { [One in Target]: object } }
>;

const toKinds = (name: Kinds | string, kind: AnyKind | undefined): Kinds => {
  if (typeof name !== "string") {
    return name;
  }

  if (kind === undefined) {
    throw new TypeError(
      `Mint: "${name}" needs a kind, such as ids.folder, so that it is known what to look for.`,
    );
  }

  return { [name]: kind };
};

/** A middleware that lets a request pass when all IDs in one place are good. */
export const createCheck =
  ({ target, isOptional, refuse }: CheckOptions) =>
  (nameOrKinds: Kinds | string, kind?: AnyKind) => {
    const kinds = Object.entries(toKinds(nameOrKinds, kind));

    return async (context: CheckedContext, next: Next) => {
      const found = new Map<string, number | string>();

      for (const [name, { parse }] of kinds) {
        const value = readValue[target](context, name);

        if (value === undefined && target === "param") {
          checkRoute(context, name);
        }

        if (value === undefined && isOptional) {
          continue;
        }

        const parsed = parse(value);

        if (parsed.status === "invalid") {
          return refuse(context, { name, because: parsed.because });
        }

        found.set(name, parsed.id);
      }

      // Hono keeps only what came last, and a route may check its IDs one by one.
      context.req.addValidatedData(target, {
        ...context.req.valid(target),
        ...Object.fromEntries(found),
      });

      return next();
    };
  };
