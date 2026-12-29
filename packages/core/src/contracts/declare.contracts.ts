import { foreign, hex, mint, MintError, number, uuid } from "src/index";
import type { Declarations } from "src/index";

declare const text: string;
declare const loose: Declarations;

// The same as `as const`: nobody may change what comes out.
declare const freeze: <const Value>(value: Value) => Value;

const frozen = freeze({
  user: "usr",
  member: { prefix: "mbr", was: ["mem", hex("mbr")] },
});

// What has to compile.
export const right = [
  mint({ kinds: {} }),
  mint({ kinds: { user: "usr", folder: "fol" } }),
  mint({ kinds: { team: "team", member: "team_member" } }),
  mint({ kinds: { old: hex("old"), device: uuid(), invoice: number() } }),
  mint({ kinds: { user: "usr", customer: foreign("cus_") } }),
  mint({ kinds: { a: foreign("sk_live_"), b: foreign("sk_test_") } }),
  mint({ kinds: { member: { prefix: "mbr", was: ["usr"] } } }),
  mint({ kinds: { user: { prefix: "usr", was: [hex("usr")] } } }),
  mint({ kinds: { user: { ...hex("usr"), was: ["usr"] } } }),
  mint({ kinds: frozen }),
  mint({ kinds: { user: "usr" }, now: Date.now }),
  mint({ kinds: { user: "usr" }, random: (bytes) => bytes.fill(4) }),
  mint({
    kinds: { user: "usr" },
    random: (bytes) => crypto.getRandomValues(bytes),
  }),
  // Nobody knows these before they run, so they are only checked then.
  mint({ kinds: { user: text, folder: text } }),
  mint({ kinds: { user: "usr", folder: text, customer: foreign(text) } }),
  mint({ kinds: loose }),
];

export const wrong = [
  // @ts-expect-error the "_" comes by itself
  mint({ kinds: { user: "usr_" } }),
  // @ts-expect-error a capital
  mint({ kinds: { user: "Usr" } }),
  // @ts-expect-error a digit
  mint({ kinds: { user: "usr2" } }),
  // @ts-expect-error nothing at all
  mint({ kinds: { user: "" } }),
  // @ts-expect-error a wrong prefix in the other form
  mint({ kinds: { user: hex("USR") } }),
  // @ts-expect-error a wrong old prefix
  mint({ kinds: { user: { prefix: "usr", was: ["User"] } } }),
  mint({
    kinds: {
      // @ts-expect-error the same prefix as person
      user: "usr",
      // @ts-expect-error the same prefix as user
      person: "usr",
    },
  }),
  mint({
    kinds: {
      // @ts-expect-error the same prefix, and a longer form does not help
      user: "usr",
      // @ts-expect-error the same prefix in the longer form
      person: hex("usr"),
    },
  }),
  mint({
    kinds: {
      // @ts-expect-error somebody has its old prefix
      member: { prefix: "mbr", was: ["usr"] },
      // @ts-expect-error an old prefix stays taken
      user: "usr",
    },
  }),
  mint({
    kinds: {
      // @ts-expect-error ours begins like theirs
      user: "cus",
      // @ts-expect-error theirs begins like ours
      customer: foreign("cus_"),
    },
  }),
  mint({
    kinds: {
      // @ts-expect-error theirs begins like theirs
      live: foreign("sk_live_"),
      // @ts-expect-error theirs is the beginning of theirs
      key: foreign("sk_"),
    },
  }),
  // @ts-expect-error a function of Mint
  mint({ kinds: { which: "whi" } }),
  // @ts-expect-error a function of Mint, too
  mint({ kinds: { either: "eit" } }),
  // @ts-expect-error a prefix is a text
  mint({ kinds: { user: 1 } }),
  // @ts-expect-error an ID of somebody else has no old prefix of ours
  mint({ kinds: { customer: { prefix: "cus", was: [foreign("cst_")] } } }),
  // @ts-expect-error a clock gives a number
  mint({ kinds: { user: "usr" }, now: () => new Date() }),
  // @ts-expect-error it is called random
  mint({ kinds: { user: "usr" }, getRandomValues: () => {} }),
  // @ts-expect-error there are no kinds
  mint({ user: "usr" }),
  // @ts-expect-error there is no such code
  new MintError("no luck", "try again"),
];
