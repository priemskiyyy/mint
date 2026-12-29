import type { Form } from "@priemskiyyy/mint/tools";

/** What can be said about a text that may be an ID. */
export type Explained =
  | {
      status: "ok";
      /** The kinds that it can be one of. Empty when nobody knows your kinds. */
      kinds: string[];
      form: Form;
      /** The ID as it is written today. */
      id: number | string;
      isOld: boolean;
      /** When it was made. An ID of somebody else does not say. */
      made: Date | null;
      uuid: string | null;
      /** The IDs of yours that have this UUID in them, for one out of a `uuid` column. */
      same: string[];
    }
  | { status: "invalid"; problem: string };
