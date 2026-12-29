import { foreign, hex, mint, number, uuid } from "src/index";
import type { AnyKind, Because, Id, IdOf, KindName, Parsed } from "src/index";
import { match } from "ts-pattern";

declare const text: string;
declare const value: unknown;

const ids = mint({
  kinds: {
    user: "usr",
    folder: "fol",
    old: hex("old"),
    member: { prefix: "mbr", was: ["mem"] },
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const share = (input: { folder: Id<"folder">; user: Id<"user"> }) => input;
const open = (folder: Id<"folder">) => folder;
const count = (all: number) => all;

const folder = ids.folder.create();
const user = ids.user.create();
const parsed = ids.folder.parse(text);
const found = ids.which(text);
const owner = ids.either("user", "member").parse(text);

// What has to compile.
share({ folder, user });
folder.toUpperCase();
ids.user.at(user).getTime();
ids.old.since(new Date()).trim();

if (parsed.status === "ok") {
  open(parsed.id);
}

if (ids.folder.is(value)) {
  open(value);
}

ids.folder.keys({ [folder]: 1 }).map(open);

if (ids.invoice.is(value)) {
  count(value);
}

const read = <One extends AnyKind>(kind: One, input: unknown): IdOf<One>[] => {
  if (kind.is(input)) {
    return [];
  }

  return [];
};

read(ids.folder, text).map(open);
read(ids.either("folder", "folder"), text).map(open);

export const labels: { [Name in KindName<typeof ids>]: string } = {
  user: "Person",
  folder: "Folder",
  old: "Old",
  member: "Member",
  device: "Device",
  customer: "Customer",
  invoice: "Invoice",
};

export const describe = (because: Because) =>
  match(because)
    .with("not a string", "not a number", () => "no ID")
    .with("another kind", () => "swapped")
    .with("broken", () => "broken")
    .exhaustive();

export const name = match(found)
  .with({ status: "invalid" }, () => "nothing")
  .with({ kind: "folder" }, ({ id }) => open(id))
  .with({ kind: "user" }, { kind: "old" }, { kind: "member" }, () => "ours")
  .with({ kind: "customer" }, () => "theirs")
  .exhaustive();

export const who = match(owner)
  .with({ status: "invalid" }, ({ because }) => because)
  .with({ kind: "user" }, ({ id }) => ids.user.uuid(id))
  .with({ kind: "member" }, ({ id }) => ids.member.uuid(id))
  .exhaustive();

export const wrong = [
  share({
    // @ts-expect-error swapped, here
    folder: user,
    // @ts-expect-error swapped, and here
    user: folder,
  }),
  // @ts-expect-error a text from anywhere
  open("fol_01h2xcejqtf2nbrexx3vqjhp41"),
  // @ts-expect-error an ID that lost its type
  open(text),
  // @ts-expect-error a changed ID is none
  open(folder.trim()),
  // @ts-expect-error nobody looked whether it is one
  open(parsed.id),
  // @ts-expect-error nobody looked which one it is
  open(found.status === "ok" ? found.id : folder),
  // @ts-expect-error the time of a user, asked at the folders
  ids.folder.at(user),
  // @ts-expect-error a number is not the number of an invoice
  ids.invoice.keys({}).includes(7),
  // @ts-expect-error others make these
  ids.customer.create(),
  // @ts-expect-error the database counts these
  ids.invoice.create(),
  // @ts-expect-error a UUID of version 4 has no time in it
  ids.device.at(ids.device.create()),
  // @ts-expect-error a UUID has no lowest one of a moment that everybody keeps to
  ids.device.since(new Date()),
  // @ts-expect-error there is no such kind
  ids.team.create(),
  // @ts-expect-error nobody can tell by a bare UUID
  ids.either("user", "device"),
  // @ts-expect-error one of nothing
  ids.either(),
  // @ts-expect-error a new ID needs nothing
  ids.user.create("usr"),
  // @ts-expect-error `uuid()` is not in the answer
  found.status === "ok" && found.kind === "device",
  // @ts-expect-error there is no reason beside "invalid", because it can be anything
  found.because,
  // @ts-expect-error an old spelling is no kind of its own
  found.status === "ok" && found.kind === "mem",
  match(found)
    .with({ status: "invalid" }, () => 0)
    .with({ kind: "user" }, { kind: "old" }, { kind: "member" }, () => 1)
    .with({ kind: "customer" }, () => 2)
    // @ts-expect-error `folder` is forgotten
    .exhaustive(),
  match(owner)
    .with({ status: "invalid" }, () => 0)
    .with({ kind: "user" }, () => 1)
    // @ts-expect-error `member` is forgotten
    .exhaustive(),
  // @ts-expect-error an answer has to be looked at
  parsed satisfies Parsed<Id<"user">>,
];

// @ts-expect-error `invoice` is forgotten
export const forgotten: { [Name in KindName<typeof ids>]: string } = {
  user: "Person",
  folder: "Folder",
  old: "Old",
  member: "Member",
  device: "Device",
  customer: "Customer",
};
