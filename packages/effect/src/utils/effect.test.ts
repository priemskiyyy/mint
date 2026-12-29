import type { AnyKind, Id, KindName } from "@priemskiyyy/mint";
import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import {
  attack,
  createTestMint,
  fuzz,
  listWrong,
} from "@priemskiyyy/mint/testing";
import { Cause, Effect, Exit, Layer, Schema } from "effect";
import * as Arbitrary from "effect/Arbitrary";
import { HttpRouter, HttpServer } from "effect/http";
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
} from "effect/http-api";
import { TestClock } from "effect/testing";
import { effect, InvalidId, schema } from "src/index";
import { smuggle } from "src/smuggle.fixture";
import type { EffectReader } from "src/index";
import { describe, expect, expectTypeOf, test } from "vitest";

const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr", hex("usr")] },
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const { folder, user, device, customer, invoice, either, Ids } = effect(ids);
const owner = either("user", "customer");

const run = Effect.runPromise;

/** The one place that gives a program what it needs, as an app has one. */
const runWith = <Value, Failure, Needs>(
  layer: Layer.Layer<Needs>,
  program: Effect.Effect<Value, Failure, Needs>,
) => run(Effect.provide(program, layer));

const readFailure = async <Value>(program: Effect.Effect<Value, InvalidId>) =>
  run(
    Effect.map(Effect.flip(program), ({ kind, because }) => ({
      kind,
      because,
    })),
  );

describe("parse", () => {
  test("gives the ID, with every old spelling as the new one", async () => {
    const id = ids.folder.create();
    const parsed = await run(folder.parse(id));

    expectTypeOf(parsed).toEqualTypeOf<Id<"folder">>();
    expect(parsed).toBe(id);
    expect(await run(user.parse("usr_01h2xcejqtf2nbrexx3vqjhp41"))).toBe(
      "mbr_01h2xcejqtf2nbrexx3vqjhp41",
    );
    expect(await run(invoice.parse("42"))).toBe(42);
    expect(await run(owner.parse("cus_Nf12"))).toBe("cus_Nf12");
  });

  test("fails with what was asked for, and why", async () => {
    expect(await readFailure(folder.parse(ids.user.create()))).toEqual({
      kind: "folder",
      because: "another kind",
    });
    expect(await readFailure(owner.parse(ids.folder.create()))).toEqual({
      kind: "user or customer",
      because: "another kind",
    });
    expect(await readFailure(invoice.parse({}))).toEqual({
      kind: "invoice",
      because: "not a number",
    });
  });

  test("a UUID finds its way back, or fails", async () => {
    const id = ids.folder.create();

    expect(await run(folder.from(folder.uuid(id)))).toBe(id);
    expect(await readFailure(folder.from("1"))).toEqual({
      kind: "folder",
      because: "broken",
    });
  });

  test("an `HttpApi` answers with 400, and reads an address like `parse`", async () => {
    const get = HttpApiEndpoint.get("get", "/:folder/:invoice", {
      params: { folder: folder.schema, invoice: invoice.schema },
      query: { by: user.schema },
      success: Schema.Struct({ invoice: invoice.schema, by: user.schema }),
      error: InvalidId,
    });

    const Api = HttpApi.make("api").add(HttpApiGroup.make("bills").add(get));

    const live = HttpApiBuilder.group(Api, "bills", (handlers) =>
      handlers.handle("get", ({ params: { invoice: id }, query: { by } }) => {
        // As when a row in the database holds something else.
        if (id === 0) {
          return Effect.fail(
            new InvalidId({ kind: "invoice", because: "broken" }),
          );
        }

        return Effect.succeed({ invoice: id, by });
      }),
    );

    const { handler } = HttpRouter.toWebHandler(
      HttpApiBuilder.layer(Api).pipe(
        Layer.provide(live),
        Layer.provide(HttpServer.layerServices),
      ),
    );

    const ask = async (invoice: string) => {
      const path = `${ids.folder.create()}/${invoice}`;

      const answer = await handler(
        new Request(`http://mint/${path}?by=usr_01h2xcejqtf2nbrexx3vqjhp41`),
      );

      return { status: answer.status, body: await answer.text() };
    };

    expect(await ask("42")).toEqual({
      status: 200,
      body: '{"invoice":42,"by":"mbr_01h2xcejqtf2nbrexx3vqjhp41"}',
    });
    expect(await ask("0")).toEqual({
      status: 400,
      body: '{"_tag":"InvalidId","kind":"invoice","because":"broken"}',
    });
    expect((await ask("042")).status).toBe(400);
    expect((await ask("1e3")).status).toBe(400);
  });

  test("the error crosses a wire and says what is wrong", () => {
    const error = new InvalidId({ kind: "folder", because: "broken" });
    const wire = JSON.stringify(Schema.encodeSync(InvalidId)(error));

    expect(error.message).toBe("This is no ID of folder: broken");
    expect(wire).toBe(
      '{"_tag":"InvalidId","kind":"folder","because":"broken"}',
    );
    expect(
      Schema.decodeUnknownSync(InvalidId)(JSON.parse(wire)),
    ).toBeInstanceOf(InvalidId);
  });
});

test("what cannot fail is as it was", () => {
  const id = ids.folder.create();

  expect(folder.at(id)).toEqual(ids.folder.at(id));
  expect(folder.is(id)).toBe(true);
  expect(folder.keys({ [id]: 1, other: 2 })).toEqual([id]);
});

describe("schema", () => {
  const Row = Schema.Struct({
    folder: folder.schema,
    user: user.schema,
    owner: owner.schema,
    invoice: invoice.schema,
  });

  test("reads and writes a whole object", () => {
    const row = {
      folder: ids.folder.create(),
      user: "usr_01h2xcejqtf2nbrexx3vqjhp41",
      owner: "cus_Nf12",
      invoice: "42",
    };

    const read = Schema.decodeUnknownSync(Row)(row);

    expectTypeOf(read.folder).toEqualTypeOf<Id<"folder">>();
    expectTypeOf(read.owner).toEqualTypeOf<Id<"customer"> | Id<"user">>();
    expectTypeOf(read.invoice).toEqualTypeOf<Id<"invoice", number>>();

    const good = {
      ...row,
      user: "mbr_01h2xcejqtf2nbrexx3vqjhp41",
      invoice: 42,
    };

    expect(read).toEqual(good);
    expect(Schema.encodeSync(Row)(read)).toEqual(good);
  });

  test("says what is wrong in the words of Mint", () => {
    const decode = Schema.decodeUnknownSync(folder.schema);

    expect(() => decode(ids.user.create())).toThrow(
      "This is an ID of something else, and not of folder",
    );
    expect(() => decode("fol_1")).toThrow("This ID of folder is broken");
    expect(() => Schema.decodeUnknownSync(invoice.schema)("042")).toThrow(
      "An ID of invoice is a whole number",
    );
  });

  test("refuses a wrong one also for whoever turns the checks off", () => {
    const decode = Schema.decodeUnknownExit(folder.schema, {
      disableChecks: true,
    });

    expect(Exit.isSuccess(decode(ids.folder.create()))).toBe(true);
    expect(Exit.isSuccess(decode(ids.user.create()))).toBe(false);
  });

  test("a client writes a number into an address", () => {
    const codec = Schema.toCodecStringTree(Row);

    const row = {
      folder: ids.folder.create(),
      user: ids.user.create(),
      owner: ids.user.create(),
      invoice: "42",
    };

    const read = Schema.decodeUnknownSync(codec)(row);

    expect(read.invoice).toBe(42);
    expect(Schema.encodeSync(codec)(read)).toEqual(row);
  });

  test("writes only an ID of its kind, in its spelling of today", () => {
    const encode = Schema.encodeUnknownSync(user.schema);

    expect(() => encode(ids.folder.create())).toThrow(
      "This is an ID of something else, and not of user",
    );
    expect(() => encode("usr_01h2xcejqtf2nbrexx3vqjhp41")).toThrow(
      "This ID has an old spelling. `parse` gives the new one.",
    );
    expect(() => Schema.encodeUnknownSync(invoice.schema)(-0)).toThrow(
      "This ID of invoice is broken",
    );
  });

  test("can be the key of a record", () => {
    const Names = Schema.Record(user.schema, Schema.String);
    const now = "mbr_01h2xcejqtf2nbrexx3vqjhp41";

    const names = Schema.decodeUnknownSync(Names)({
      usr_01h2xcejqtf2nbrexx3vqjhp41: "Ada",
    });

    expectTypeOf<keyof typeof names>().toEqualTypeOf<Id<"user">>();

    expect(names).toEqual({ [now]: "Ada" });
    expect(Schema.encodeSync(Names)(names)).toEqual({ [now]: "Ada" });

    // Like `ids.user.keys`, Effect leaves out what is no ID of this kind.
    const others = { [ids.folder.create()]: "Ada" };

    expect(Schema.decodeUnknownSync(Names)(others)).toEqual({});
    expect(() =>
      Schema.decodeUnknownSync(Names, { onExcessProperty: "error" })(others),
    ).toThrow("Expected no excess property");
  });

  test("has the same JSON Schema as the kind", () => {
    const options = { target: "draft-2020-12" };

    for (const kind of [ids.folder, ids.user, ids.device, ids.customer]) {
      expect(Schema.toJsonSchemaDocument(schema(kind)).schema).toEqual(
        kind["~standard"].jsonSchema.input(options),
      );
    }

    expect(Schema.toJsonSchemaDocument(owner.schema).schema).toEqual({
      type: "string",
      allOf: [
        ids.either("user", "customer")["~standard"].jsonSchema.input(options),
      ],
    });
    expect(Schema.toJsonSchemaDocument(invoice.schema).schema).toMatchObject({
      anyOf: [{ type: "number" }, { type: "string" }],
      allOf: [ids.invoice["~standard"].jsonSchema.input(options)],
    });
  });

  test("a property test gets real IDs from it", async () => {
    for (const kind of [
      ids.folder,
      ids.user,
      ids.device,
      ids.customer,
      ids.invoice,
    ]) {
      const made = await run(
        Arbitrary.sampleEffect(Arbitrary.schema(schema(kind))),
      );

      expect(made.length).toBeGreaterThan(0);
      expect(made.every((id) => kind.is(id))).toBe(true);
    }
  });

  test("draws every kind of an `either`, also beside short IDs of somebody else", async () => {
    const some = schema(ids.either("folder", "customer"));

    const made = await run(
      Arbitrary.sampleEffect(Arbitrary.schema(some), { count: 100, seed: 1 }),
    );

    const drawn = made.map((id) => ids.which(id));

    expect(drawn.filter(({ status }) => status === "invalid")).toEqual([]);

    for (const kind of ["folder", "customer"]) {
      expect(
        drawn.some((found) => "kind" in found && found.kind === kind),
      ).toBe(true);
    }
  });
});

describe("law 7: the same verdict as `parse`", () => {
  const pairs = {
    folder: [ids.folder, folder],
    user: [ids.user, user],
    device: [ids.device, device],
    customer: [ids.customer, customer],
    invoice: [ids.invoice, invoice],
  } satisfies Record<KindName<typeof ids>, [AnyKind, EffectReader<AnyKind>]>;

  const good = [
    ids.folder.create(),
    ids.user.create(),
    ids.device.create(),
    "usr_01h2xcejqtf2nbrexx3vqjhp41",
    "cus_Nf12",
    42,
    "42",
    0,
    `${Number.MAX_SAFE_INTEGER}`,
  ];

  const values = [
    ...good,
    ...listWrong({ ids, kind: "folder" }).map(({ value }) => value),
    ...listWrong({ ids, kind: "user" }).map(({ value }) => value),
    ...listWrong({ ids, kind: "device" }).map(({ value }) => value),
    // What `Number` reads, and `parse` does not.
    ...["042", "+42", "42.0", "1e3", "0x10", "00", ".0", "-0", " 42", ""],
    ...["9007199254740993", "9007199254740991.4", "Infinity"],
    ...[-0, -1, 0.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53],
  ];

  test.each(Object.entries<[AnyKind, EffectReader<AnyKind>]>(pairs))(
    "of %s",
    (_, [kind, border]) => {
      const readKind = (value: unknown) => {
        const parsed = kind.parse(value);

        if (parsed.status === "invalid") {
          return "invalid";
        }

        return parsed.id;
      };

      const readExit = <Failure>(exit: Exit.Exit<unknown, Failure>) => {
        if (Exit.isSuccess(exit)) {
          return exit.value;
        }

        return "invalid";
      };

      const decode = Schema.decodeUnknownExit(border.schema);
      const verdicts = values.map(readKind);

      // Good ones and wrong ones, or this test says nothing.
      expect(new Set(verdicts.map((one) => one === "invalid")).size).toBe(2);
      expect(values.map((value) => readExit(decode(value)))).toEqual(verdicts);
      expect(
        values.map((value) =>
          readExit(Effect.runSyncExit(border.parse(value))),
        ),
      ).toEqual(verdicts);

      const unchecked = Schema.decodeUnknownExit(border.schema, {
        disableChecks: true,
      });

      expect(values.map((value) => readExit(unchecked(value)))).toEqual(
        verdicts,
      );

      // How an `HttpApi` reads a path and a query, where everything is a text.
      const codec = Schema.toCodecStringTree(border.schema);
      const texts = values.filter((value) => typeof value === "string");

      expect(
        texts.map((text) => readExit(Schema.decodeUnknownExit(codec)(text))),
      ).toEqual(texts.map(readKind));
    },
  );

  test("and what `attack` and `fuzz` think of", async () => {
    const isDecoded = Schema.decodeUnknownExit(folder.schema);
    const takes = (value: unknown) => Exit.isSuccess(isDecoded(value));

    expect(await attack({ ids, kind: "folder", takes })).toEqual([]);
    expect(await fuzz({ ids, kind: "folder", runs: 3000, takes })).toEqual([]);
  });
});

describe("Ids", () => {
  const three = Effect.all([folder.create, user.create, folder.create]);

  test("the app gets real IDs, of now and in order", async () => {
    const before = Date.now();
    const [one, , two] = await runWith(Ids.layer, three);

    expectTypeOf(one).toEqualTypeOf<Id<"folder">>();
    expect(ids.folder.is(one)).toBe(true);
    expect(two > one).toBe(true);
    expect(ids.folder.at(one).getTime()).toBeGreaterThanOrEqual(before);
    expect(await runWith(Ids.layer, folder.create)).not.toBe(one);
  });

  test("IDs stay in order, also when every program gets the layer anew and the app makes some without Effect", () => {
    const program = Effect.provide(folder.create, Ids.layer);

    // A key of Drizzle is made without Effect.
    const made = Array.from({ length: 2500 }, () => [
      Effect.runSync(program),
      ids.folder.create(),
    ]).flat();

    expect(Array.from(made).sort()).toEqual(made);
  });

  test("a test gets the same ones in every run, and those of `createTestMint`", async () => {
    const same = createTestMint(ids);

    const expected = [
      same.folder.create(),
      same.user.create(),
      same.folder.create(),
    ];

    expect(await runWith(Ids.test(), three)).toEqual(expected);
    expect(await runWith(Ids.test({ seed: 1 }), three)).toEqual(expected);
    expect(await runWith(Ids.test({ seed: 2 }), three)).not.toEqual(expected);
  });

  test("a test says when it is", async () => {
    const now = "2030-01-01T00:00:00Z";
    const id = await runWith(Ids.test({ now }), folder.create);

    expect(folder.at(id)).toEqual(new Date(now));
  });

  test.each([
    ["Ids.layer", Ids.layer],
    ["Ids.test()", Ids.test()],
  ])("`TestClock` decides when it is, with %s", async (_, layer) => {
    const program = Effect.map(
      Effect.all([folder.create, TestClock.adjust("2 days"), folder.create]),
      ([first, , second]) => [folder.at(first), folder.at(second)],
    );

    const [first, second] = await runWith(
      Layer.merge(layer, TestClock.layer()),
      program,
    );

    expect([first, second]).toEqual([new Date(0), new Date(172_800_000)]);
  });

  test("many fibers at once make IDs that are all different, and in order", async () => {
    const many = Effect.all(
      Array.from({ length: 5000 }, () =>
        Effect.tap(folder.create, () => Effect.yieldNow),
      ),
      { concurrency: "unbounded" },
    );

    const made = await runWith(Ids.layer, many);

    expect(new Set(made).size).toBe(5000);
    expect(Array.from(made).sort()).toEqual(made);
  });

  test("two mints in one app are two services", async () => {
    const other = effect(mint({ kinds: { film: "flm" } }));
    const both = Effect.all([folder.create, other.film.create]);
    const layers = Layer.merge(Ids.layer, other.Ids.layer);
    const [one, two] = await runWith(layers, both);

    expect([one.slice(0, 4), two.slice(0, 4)]).toEqual(["fol_", "flm_"]);
  });

  test("a kind that somebody else makes has nothing to create", async () => {
    const program = Effect.flatMap(Ids, ({ create }) =>
      create(smuggle<"folder">("customer")),
    );

    const exit = await runWith(Ids.layer, Effect.exit(program));

    expect(`${Exit.isFailure(exit) && Cause.pretty(exit.cause)}`).toContain(
      'there are no IDs of "customer" to make',
    );
  });

  test("no random is a mistake of the programmer, so nobody has to handle it", async () => {
    const broken = effect(
      mint({
        kinds: { folder: "fol" },
        random: () => {
          throw new Error("This phone has no random.");
        },
      }),
    );

    const exit = await runWith(
      broken.Ids.layer,
      Effect.exit(broken.folder.create),
    );

    expect(Exit.isFailure(exit) && Cause.hasDies(exit.cause)).toBe(true);
  });
});

test("a kind called Ids is refused, because that is the service", () => {
  expect(() =>
    effect(mint({ kinds: { Ids: "ids" } })),
  ).toThrowErrorMatchingInlineSnapshot(
    `[MintError: Mint: \`Ids\` is the service that makes IDs in Effect. Call the kind something else. Its prefix can stay.]`,
  );
});
