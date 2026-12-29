import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";

/** Kinds of every form, as an app has them. */
export const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr"] },
    note: hex("note"),
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});
