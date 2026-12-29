import type { Spec } from "src/types/Spec";

/**
 * A bare UUID, for a column that has no prefix. It reads versions 1 to 8 and makes version 7.
 *
 * Without a prefix nobody can say what it belongs to, so `which` leaves it out.
 *
 * @example
 * ```ts
 * mint({ kinds: { device: uuid() } });
 * ```
 */
export const uuid = (): Spec<"uuid", ""> => ({ form: "uuid", prefix: "" });
