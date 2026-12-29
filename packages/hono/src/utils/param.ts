import { hono } from "src/utils/hono";

/**
 * An ID in the address. A wrong one is a page that is not there: 404 with `{ status: "notFound" }`. Say the same where the thing does not exist, and the answer tells a stranger nothing.
 *
 * @example
 * ```ts
 * app.get("/folders/:folder", param("folder", ids.folder), (context) => {
 *   const { folder } = context.req.valid("param"); // Id<"folder">
 * });
 *
 * app.get(
 *   "/folders/:folder/users/:user",
 *   param({ folder: ids.folder, user: ids.user }),
 *   show,
 * );
 * ```
 */
export const { param } = hono();
