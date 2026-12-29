import type { Invalid } from "src/types/Invalid";

/**
 * What `parse` answers. A wrong ID is an answer, and never a throw.
 *
 * @example
 * ```ts
 * const parsed = ids.folder.parse(body.folder);
 *
 * if (parsed.status === "invalid") {
 *   return reply(400, parsed.because);
 * }
 *
 * open(parsed.id); // Id<"folder">
 * ```
 */
export type Parsed<One> = { status: "ok"; id: One } | Invalid;
