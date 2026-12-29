import { foreign, hex, mint, number, uuid } from "src/index";
import { listMakers } from "src/testing/internal/listMakers";

/** One kind of everything that can be declared, and prefixes that are easy to mix up. */
export const ids = mint({
  kinds: {
    user: "usr",
    team: "team",
    member: "team_member",
    old: hex("old"),
    moved: { prefix: "mov", was: ["mvd", hex("mov"), hex("mover")] },
    back: { ...hex("bak"), was: ["bak"] },
    device: uuid(),
    customer: foreign("cus_"),
    price: foreign("price-(1)."),
    invoice: number(),
  },
});

/** Those of them whose IDs we make. */
export const makers = listMakers(ids);
