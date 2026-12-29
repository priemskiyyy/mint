import { foreign, mint, number, uuid } from "src/index";
import type { Id } from "src/index";
import { attack, createTestMint, fuzz, listWrong, stress } from "src/testing";

const ids = mint({
  kinds: {
    user: "usr",
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const test = createTestMint(ids);
const open = (user: Id<"user">) => user;

// What has to compile.
export const right = [
  open(test.user.make(1)),
  open(test.user.create()),
  test.device.make(1),
  createTestMint(ids, { seed: 2, now: new Date(0) }),
  createTestMint(ids, { now: () => 0 }),
  attack({ ids, kind: "user", takes: ids.user.is }),
  attack({ ids: test, kind: "device", takes: async () => false }),
  fuzz({ ids, kind: "user", takes: ids.user.is, runs: 10, seed: 3 }),
  listWrong({ ids, kind: "user", onlyText: true }),
  stress({ ids, runs: 10 }),
];

export const wrong = [
  // @ts-expect-error the ID of a device
  open(test.device.make(1)),
  // @ts-expect-error others make these
  test.customer.make(1),
  // @ts-expect-error the database counts these
  test.invoice.make(1),
  // @ts-expect-error which one
  test.user.make(),
  // @ts-expect-error `make` is not for the app
  ids.user.make(1),
  // @ts-expect-error nobody here can make a good one to begin with
  attack({ ids, kind: "customer", takes: () => true }),
  // @ts-expect-error there is no such kind
  attack({ ids, kind: "folder", takes: () => true }),
  // @ts-expect-error it says whether it was taken
  attack({ ids, kind: "user", takes: () => "yes" }),
  // @ts-expect-error a function of Mint is no kind
  listWrong({ ids, kind: "which" }),
  // @ts-expect-error a mint, and not one kind of it
  stress({ ids: ids.user }),
  // @ts-expect-error a seed is a number
  createTestMint(ids, { seed: "1" }),
];
