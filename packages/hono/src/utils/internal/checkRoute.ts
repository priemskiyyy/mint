import type { Context, Env } from "hono";
import { routePath } from "hono/route";

/** Throws when the route has no such place. Every request would be refused there, and nobody could see why. */
export const checkRoute = (context: Context<Env, string>, name: string) => {
  const path = routePath(context);

  if (!path.split(/[/{?]/).includes(`:${name}`)) {
    throw new Error(
      `Mint: the route "${path}" has no ":${name}", so \`param("${name}", …)\` would refuse every request. Give both the same name.`,
    );
  }
};
