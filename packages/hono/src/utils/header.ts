import { hono } from "src/utils/hono";

/**
 * An ID in a header. A wrong one is a mistake of whoever asks: 400 with `{ status: "badId", name, because }`.
 *
 * @example
 * ```ts
 * app.use(header("x-team", ids.team), async (context, next) => {
 *   const { "x-team": team } = context.req.valid("header"); // Id<"team">
 *   await next();
 * });
 * ```
 */
export const { header } = hono();
