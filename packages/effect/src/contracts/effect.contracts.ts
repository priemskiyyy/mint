import { foreign, mint, number, uuid } from "@priemskiyyy/mint";
import type { Id } from "@priemskiyyy/mint";
import { Effect, Schema } from "effect";
import type { Layer } from "effect";
import { effect, InvalidId, schema } from "src/index";

const ids = mint({
  kinds: {
    folder: "fol",
    user: "usr",
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const films = effect(mint({ kinds: { film: "flm" } }));
const { folder, user, device, customer, invoice, either, Ids } = effect(ids);

const wantsFolder = (id: Id<"folder">) => id;

export const program = Effect.gen(function* () {
  const made = yield* folder.create;
  const parsed = yield* user.parse("");

  wantsFolder(made);
  wantsFolder(yield* folder.from(""));
  // @ts-expect-error the two cannot be mixed up
  wantsFolder(parsed);
  // @ts-expect-error nor what came out of a schema
  wantsFolder(yield* Schema.decodeUnknownEffect(user.schema)(""));

  return made;
});

declare const failure: Effect.Error<typeof program>;

// @ts-expect-error a wrong ID has to be handled
export const unhandled: never = failure;

export const handled = program.pipe(
  Effect.catchTag("InvalidId", ({ because }) => {
    // @ts-expect-error there is no such reason
    const isLate = because === "late";

    return Effect.succeed(isLate);
  }),
);

declare const needed: Effect.Services<typeof folder.create>;
declare const given: Layer.Success<typeof films.Ids.layer>;

// @ts-expect-error whoever makes an ID needs `Ids`
export const nothing: never = needed;

// @ts-expect-error and the `Ids` of another mint is another one
export const other: typeof needed = given;

const more = effect(mint({ kinds: { film: "flm", device: uuid() } }));

declare const givenMore: Layer.Success<typeof more.Ids.layer>;

// @ts-expect-error also when that mint has all of these and one more
export const another: typeof given = givenMore;

// @ts-expect-error or one less
export const less: typeof givenMore = given;

Effect.runSync(Effect.provide(folder.create, Ids.layer));
Effect.runSync(Effect.provide(device.create, Ids.test({ seed: 2 })));

// @ts-expect-error somebody else makes these
export const one = customer.create;

// @ts-expect-error and these the database counts
export const two = invoice.create;

// @ts-expect-error a bare UUID has no time
export const three = device.at;

export const Row = Schema.Struct({
  folder: folder.schema,
  owner: either("user", "customer").schema,
  invoice: schema(ids.invoice),
});

export const row: typeof Row.Encoded = { folder: "", owner: "", invoice: 1 };

// @ts-expect-error a text that nobody checked is no ID
export const wrong: typeof Row.Type = row;

// @ts-expect-error a device has no prefix, so nobody can tell
either("user", "device");

// @ts-expect-error there is no such kind
either("user", "team");

// @ts-expect-error there is no such reason
new InvalidId({ kind: "folder", because: "late" });

// @ts-expect-error a schema is made of a kind
schema("folder");

export const Names = Schema.Record(user.schema, Schema.String);
export const names: typeof Names.Type = {};

// @ts-expect-error a folder is no key of it
export const ada = names[Effect.runSync(folder.from(""))];

// @ts-expect-error Effect would keep the old spelling of these
Schema.Record(either("user", "folder").schema, Schema.String);

// @ts-expect-error a number is no key of an object
Schema.Record(invoice.schema, Schema.String);
