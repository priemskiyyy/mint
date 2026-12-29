import { hono } from "src/utils/hono";

/**
 * An ID in the query. A wrong one is a mistake of whoever asks: 400 with `{ status: "badId", name, because }`. The same name twice is refused, because nobody can say which one is meant.
 *
 * @example
 * ```ts
 * app.get("/search", query("in", ids.folder), (context) => {
 *   const { in: folder } = context.req.valid("query"); // Id<"folder">
 * });
 *
 * app.get("/all", query.optional("in", ids.folder), show); // it may be missing
 * ```
 */
export const { query } = hono();
