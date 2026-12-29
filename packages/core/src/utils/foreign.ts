import type { Spec } from "src/types/Spec";

/**
 * An ID that another service makes, so we only check it. The prefix is written with its underscore, as the service writes it.
 *
 * @example
 * ```ts
 * mint({ kinds: { customer: foreign("cus_") } }); // Stripe
 * ```
 */
export const foreign = <const Prefix extends string>(
  prefix: Prefix,
): Spec<"foreign", Prefix> => ({ form: "foreign", prefix });
