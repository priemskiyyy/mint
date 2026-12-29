import type { Because } from "@priemskiyyy/mint";

/** What whoever asked reads about a wrong ID in a query or a header. */
export type BadId = {
  status: "badId";
  /** The name of the query or the header, as you call it. */
  name: string;
  because: Because;
};
