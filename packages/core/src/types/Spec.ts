import type { Form } from "src/types/Form";

/**
 * How a kind is written, as `hex()`, `uuid()`, `foreign()` and `number()` say it.
 *
 * @example
 * ```ts
 * const old: Spec<"hex", "usr"> = hex("usr");
 * ```
 */
export type Spec<
  Written extends Form = Form,
  Prefix extends string = string,
> = {
  form: Written;
  prefix: Prefix;
};
