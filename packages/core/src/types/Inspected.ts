import type { Form } from "src/types/Form";
import type { OwnForm } from "src/types/OwnForm";

/** What a kind was declared with, and nothing left out. */
export type Inspected = {
  /** As you call it in the code. */
  name: string;
  form: Form;
  /** Empty for `uuid()` and `number()`. */
  prefix: string;
  /** Every older way to write its IDs, as in `was`. Empty when there is none. */
  was: { form: OwnForm; prefix: string }[];
};
