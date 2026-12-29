import type { Form } from "src/types/Form";
import type { Spelling } from "src/types/internal/Spelling";
import type { OwnForm } from "src/types/OwnForm";

/** A kind as it was declared, with nothing left out. */
export type Shape =
  | {
      [Other in Exclude<Form, OwnForm>]: {
        name: string;
        form: Other;
        prefix: string;
      };
    }[Exclude<Form, OwnForm>]
  | (Spelling & { name: string; was: Spelling[] });
