import type {
  StandardJSONSchemaV1,
  StandardSchemaV1,
} from "@standard-schema/spec";
import { foreign, mint, number, uuid } from "src/index";
import type { Id } from "src/index";

const ids = mint({
  kinds: {
    user: "usr",
    team: "team",
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

/** What a library does with a schema, by the types of the standard itself. */
declare const check: <Schema extends StandardSchemaV1 & StandardJSONSchemaV1>(
  schema: Schema,
) => {
  before: StandardSchemaV1.InferInput<Schema>;
  after: StandardSchemaV1.InferOutput<Schema>;
};

declare const take: <Value>(value: Value) => void;

// What has to compile. Every kind is a schema by the types of the standard, and not only by ours.
take<Id<"user">>(check(ids.user).after);
take<Id<"device">>(check(ids.device).after);
take<Id<"customer">>(check(ids.customer).after);
take<Id<"invoice", number>>(check(ids.invoice).after);
take<Id<"team"> | Id<"user">>(check(ids.either("user", "team")).after);
take<string>(check(ids.user).before);
take<number | string>(check(ids.invoice).before);

export const wrong = [
  // @ts-expect-error a schema keeps the kind
  take<Id<"team">>(check(ids.user).after),
  // @ts-expect-error an address holds text
  take<number>(check(ids.invoice).before),
  // @ts-expect-error it may be a user
  take<Id<"team">>(check(ids.either("user", "team")).after),
  // @ts-expect-error all kinds together are no schema
  check(ids),
];
