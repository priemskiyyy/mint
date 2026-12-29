import { foreign, hex, mint, number, uuid } from "src/index";
import type { Declarations, Id, Random } from "src/index";
import { ids } from "src/laws/ids.fixture";
import { smuggle } from "src/laws/smuggle.fixture";
import { afterEach, describe, expect, test, vi } from "vitest";

const now = () => Date.parse("2027-01-10T12:00:00.123Z");

const fill =
  (byte: number): Random =>
  (bytes) =>
    bytes.fill(byte);

/** Kinds that the compiler does not know, as from a file or from JavaScript. */
const mintLoosely = (kinds: Declarations) => mint<Declarations>({ kinds });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("one declaration gives everything", () => {
  const { folder } = mint({ kinds: { folder: "fol" }, now, random: fill(7) });
  const id = folder.create();

  expect(id).toBe("fol_01mbzqgfkve1r8e1r70w3ge1r7");
});

describe("what a kind can do", () => {
  test.each([
    ["user", ["at", "create", "from", "since", "uuid"]],
    ["old", ["at", "create", "from", "since", "uuid"]],
    ["moved", ["at", "create", "from", "since", "uuid"]],
    ["device", ["create", "from", "uuid"]],
    ["customer", []],
    ["invoice", []],
  ] satisfies [keyof typeof ids, string[]][])(
    "%s has no function that it cannot have",
    (name, functions) => {
      expect(Object.keys(ids[name]).sort()).toEqual(
        [
          ...["name", "prefix", "parse", "is", "keys", "~standard"],
          ...functions,
        ].sort(),
      );
    },
  );

  test("whoever walks over the kinds meets the kinds and two functions", () => {
    expect(Object.keys(ids).sort()).toEqual(
      [
        ...["back", "customer", "device", "invoice", "member", "moved", "old"],
        ...["price", "team", "user", "either", "which"],
      ].sort(),
    );
  });
});

describe("the time", () => {
  const timed = mint({
    kinds: { user: "usr", old: hex("old") },
    now,
  });

  test("`at` says when an ID was made", () => {
    expect(timed.user.at(timed.user.create()).toISOString()).toBe(
      "2027-01-10T12:00:00.123Z",
    );
    expect(timed.old.at(timed.old.create()).toISOString()).toBe(
      "2027-01-10T12:00:00.123Z",
    );
  });

  test("`since` is the lowest ID of a moment", () => {
    let clock = Date.parse("2027-01-10T00:00:00Z") - 4;
    const start = new Date("2027-01-10T00:00:00Z");
    const end = new Date("2027-01-10T00:00:00.003Z");

    const moving = mint({
      kinds: { user: "usr", old: hex("old") },
      now: () => clock,
    });

    const all = Array.from({ length: 9 }, () => {
      clock += 1;

      return { user: moving.user.create(), old: moving.old.create() };
    });

    const { user, old } = moving;

    expect(
      all.filter(
        (one) =>
          one.user >= user.since(start) &&
          one.user < user.since(end) &&
          one.old >= old.since(start) &&
          one.old < old.since(end),
      ),
    ).toEqual(all.slice(3, 6));

    expect(moving.user.is(moving.user.since(start))).toBe(true);
    expect(moving.user.uuid(moving.user.since(start))).toBe(
      "01a2fce5-1000-7000-8000-000000000000",
    );
  });

  test("`since` refuses what is no moment of an ID", () => {
    for (const moment of [
      new Date(Number.NaN),
      new Date(-1),
      new Date(2 ** 48),
    ]) {
      expect(() => timed.user.since(moment)).toThrow(RangeError);
    }

    expect(() =>
      timed.user.since(new Date(Number.NaN)),
    ).toThrowErrorMatchingInlineSnapshot(
      `[RangeError: Mint: Invalid Date is no moment that an ID can have. Give a Date from 1970 on.]`,
    );
  });
});

describe("`keys`", () => {
  test("gives the IDs of a record and leaves out everything else", () => {
    const [one, two, team] = [
      ids.user.create(),
      ids.user.create(),
      ids.team.create(),
    ];

    expect(
      ids.user.keys({ [one]: 1, [two]: 2, [team]: 3, [`${one} `]: 4, x: 5 }),
    ).toEqual([one, two]);
  });

  test("gives numbers as numbers, as `Object.keys` does not", () => {
    expect(ids.invoice.keys({ 7: "a", 42: "b", "042": "c", x: "d" })).toEqual([
      7, 42,
    ]);
  });

  test("leaves out an old spelling, under which nothing would be found", () => {
    const { user } = mint({ kinds: { user: { prefix: "usr", was: ["mem"] } } });

    expect(
      user.keys({
        mem_01h2xcejqtf2nbrexx3vqjhp41: 1,
        usr_01h2xcejqtf2nbrexx3vqjhp41: 2,
      }),
    ).toEqual(["usr_01h2xcejqtf2nbrexx3vqjhp41"]);
  });
});

test("`which` finds the kind of an old spelling, and gives the ID of today", () => {
  const { which } = mint({
    kinds: { user: { prefix: "usr", was: ["mem"] }, team: "team" },
  });

  expect(which("mem_01h2xcejqtf2nbrexx3vqjhp41")).toEqual({
    status: "ok",
    kind: "user",
    id: "usr_01h2xcejqtf2nbrexx3vqjhp41",
  });
});

describe("a value that got past `parse`", () => {
  test("is said, and gives no wrong date", () => {
    expect(() =>
      ids.user.at(smuggle<Id<"user">>("fol_01h2xcejqtf2nbrexx3vqjhp41")),
    ).toThrowErrorMatchingInlineSnapshot(
      `[MintError: Mint: this is no ID of user, it is another kind. Something got here past \`parse\`. Call ids.user.parse(value) where the value comes in.]`,
    );
    expect(() =>
      ids.user.uuid(smuggle<Id<"user">>(null)),
    ).toThrowErrorMatchingInlineSnapshot(
      `[MintError: Mint: this is no ID of user, it is not a string. Something got here past \`parse\`. Call ids.user.parse(value) where the value comes in.]`,
    );
  });

  test("may still be an old spelling, which is read", () => {
    expect(
      ids.moved
        .at(smuggle<Id<"moved">>("mvd_01h2xcejqtf2nbrexx3vqjhp41"))
        .toISOString(),
    ).toBe("2023-06-14T16:40:03.066Z");
  });
});

test("`from` answers for everything, also from JavaScript", () => {
  expect(ids.user.from(smuggle<string>(7))).toEqual({
    status: "invalid",
    because: "not a string",
  });
});

describe("a mistake of the programmer is thrown", () => {
  test.each([["", "Usr", "usr_", "_usr", "us1", "ü", "a".repeat(64), "usr\n"]])(
    "a prefix that is none",
    (...prefixes) => {
      for (const prefix of prefixes) {
        expect(() => mintLoosely({ user: prefix }), prefix).toThrow(
          expect.objectContaining({ code: "bad prefix" }),
        );
        expect(() => mintLoosely({ user: hex(prefix) }), prefix).toThrow(
          expect.objectContaining({ code: "bad prefix" }),
        );
        expect(
          () => mintLoosely({ user: { prefix: "usr", was: [prefix] } }),
          prefix,
        ).toThrow(expect.objectContaining({ code: "bad prefix" }));
      }

      for (const prefix of ["", "a b", "ü", "a".repeat(65)]) {
        expect(
          () => mintLoosely({ customer: foreign(prefix) }),
          prefix,
        ).toThrow(expect.objectContaining({ code: "bad prefix" }));
      }
    },
  );

  test("the longest prefixes are fine", () => {
    const longest = mintLoosely({
      user: "a".repeat(63),
      customer: foreign("b".repeat(64)),
    });

    expect(Object.keys(longest)).toContain("customer");
  });

  test.each<[string, Declarations]>([
    ["the same prefix", { user: "usr", person: "usr" }],
    ["the same prefix in another form", { user: "usr", old: hex("usr") }],
    ["one of theirs", { user: "cus", customer: foreign("cus_") }],
    ["one of theirs, behind it", { customer: foreign("cus_"), user: "cus" }],
    ["one that begins like theirs", { a: "cus_x", customer: foreign("cus_") }],
    ["theirs begins like ours", { a: "cus", customer: foreign("cus_x_") }],
    ["two of theirs", { a: foreign("sk_"), b: foreign("sk_live_") }],
    ["an old one", { member: { prefix: "mbr", was: ["usr"] }, user: "usr" }],
    [
      "an old one in another form",
      { member: { prefix: "mbr", was: ["usr"] }, user: hex("usr") },
    ],
    ["its own as an old one", { member: { prefix: "mbr", was: ["mbr"] } }],
    ["the same old one twice", { a: { prefix: "b", was: ["c", "c"] } }],
  ])("two kinds that nobody could tell apart: %s", (_, kinds) => {
    expect(() => mintLoosely(kinds)).toThrow(
      expect.objectContaining({ code: "prefix taken" }),
    );
  });

  test.each<[string, Declarations]>([
    ["a prefix inside another one", { team: "team", member: "team_member" }],
    ["both forms of one kind", { user: { prefix: "usr", was: [hex("usr")] } }],
    ["the other way round", { user: { ...hex("usr"), was: ["usr"] } }],
    ["theirs beside ours", { user: "usr", customer: foreign("cus_") }],
    ["kinds without a prefix", { a: uuid(), b: uuid(), c: number() }],
    ["none at all", {}],
  ])("but not at %s", (_, kinds) => {
    expect(() => mintLoosely(kinds)).not.toThrow();
  });

  test("a kind that is called like a function of Mint", () => {
    for (const name of ["which", "either"]) {
      expect(() => mintLoosely({ [name]: "whi" })).toThrow(
        expect.objectContaining({ code: "name taken" }),
      );
    }
  });

  test("random numbers that are none", () => {
    const { user } = mint({ kinds: { user: "usr" }, random: () => {} });

    expect(() => user.create()).toThrow(
      expect.objectContaining({ code: "broken random" }),
    );

    const same = mint({ kinds: { user: "usr" }, random: fill(7) });

    same.user.create();

    expect(() => same.user.create()).toThrow(
      expect.objectContaining({ code: "broken random" }),
    );
  });

  test.each([Number.NaN, -1, 2 ** 48, Number.POSITIVE_INFINITY])(
    "a clock that says %s",
    (moment) => {
      const { user } = mint({ kinds: { user: "usr" }, now: () => moment });

      expect(() => user.create()).toThrow(
        expect.objectContaining({ code: "broken clock" }),
      );
    },
  );

  test.each([null, "5", true, new Date(5), 5n])(
    "a clock that gives something else than a number: %s",
    (moment) => {
      const { user } = mint({
        kinds: { user: "usr" },
        now: () => smuggle<number>(moment),
      });

      expect(() => user.create()).toThrow(
        expect.objectContaining({ code: "broken clock" }),
      );
    },
  );

  test("a clock at its end, when the counter runs out", () => {
    const { user } = mint({
      kinds: { user: "usr" },
      now: () => 2 ** 48 - 1,
    });

    const makeAll = () => {
      for (let made = 0; made < 4097; made += 1) {
        expect(user.is(user.create())).toBe(true);
      }
    };

    expect(makeAll).toThrow(expect.objectContaining({ code: "broken clock" }));
    expect(() => user.create()).toThrow(
      expect.objectContaining({ code: "broken clock" }),
    );
  });

  test("a clock may give a fraction, as `performance` does", () => {
    const { user } = mint({ kinds: { user: "usr" }, now: () => 1234.9 });

    expect(user.at(user.create()).getTime()).toBe(1234);
  });
});

describe("a platform without random numbers", () => {
  test.each([undefined, null, {}, { getRandomValues: "no" }])(
    "starts and reads, and says it at the first `create`: %s",
    (crypto) => {
      vi.stubGlobal("crypto", crypto);

      const { user } = mint({ kinds: { user: "usr" } });

      expect(user.is("usr_01h2xcejqtf2nbrexx3vqjhp41")).toBe(true);
      expect(() => user.create()).toThrow(
        expect.objectContaining({ code: "no random" }),
      );
    },
  );

  test("takes them from outside", () => {
    vi.stubGlobal("crypto", undefined);

    const { user } = mint({ kinds: { user: "usr" }, random: fill(3) });

    expect(user.is(user.create())).toBe(true);
  });
});

describe("the messages of the mistakes that people make most", () => {
  const listMessages = (attempts: (() => unknown)[]) =>
    attempts.map((attempt) => {
      try {
        attempt();
      } catch (error) {
        return String(error);
      }

      return "nothing was thrown";
    });

  test("say what to do", () => {
    const silent = mint({ kinds: { user: "usr" }, random: () => {} });

    const seconds = mint({
      kinds: { user: "usr" },
      now: () => Number.NaN,
      random: fill(1),
    });

    vi.stubGlobal("crypto", undefined);

    const phone = mint({ kinds: { user: "usr" } });

    expect(
      listMessages([
        () => mintLoosely({ user: "usr_" }),
        () => mintLoosely({ user: "User" }),
        () => mintLoosely({ customer: foreign("cus ") }),
        () => mintLoosely({ user: "usr", person: "usr" }),
        () => mintLoosely({ customer: foreign("cus_"), user: "cus" }),
        () =>
          mintLoosely({ member: { prefix: "mbr", was: ["usr"] }, user: "usr" }),
        () => mintLoosely({ member: { prefix: "mbr", was: ["mbr"] } }),
        () => mintLoosely({ which: "whi" }),
        () => phone.user.create(),
        () => silent.user.create(),
        () => seconds.user.create(),
      ]),
    ).toEqual([
      'MintError: Mint: "usr_" of user is no prefix. It has to be 1 to 63 letters from a to z, with "_" only between them, such as "usr". The "_" behind it comes by itself.',
      'MintError: Mint: "User" of user is no prefix. It has to be 1 to 63 letters from a to z, with "_" only between them, such as "usr". The "_" behind it comes by itself.',
      'MintError: Mint: "cus " of customer is no prefix. It has to be 1 to 64 visible signs, written as the service writes it, such as "cus_".',
      'MintError: Mint: nobody could tell user and person apart, because of "usr_" and "usr_". Give one of them another prefix.',
      'MintError: Mint: nobody could tell customer and user apart, because of "cus_" and "cus_". Give one of them another prefix.',
      'MintError: Mint: nobody could tell member and user apart, because of "usr_" and "usr_". Give one of them another prefix. An old one in `was` stays taken, because old IDs still come.',
      'MintError: Mint: member has "mbr_" twice. Take one of them out of `was`.',
      "MintError: Mint: `which` is a function of Mint. Call the kind something else. Its prefix can stay.",
      "MintError: Mint: this platform has no `crypto.getRandomValues`. In React Native, install expo-crypto and write `mint({ kinds, random: Crypto.getRandomValues })`.",
      "MintError: Mint: `random` gave the same bytes twice, or only zeros. It has to fill the array that it gets before it returns, as `crypto.getRandomValues` does.",
      "MintError: Mint: the clock says NaN. `now` has to give the milliseconds since 1970, such as Date.now().",
    ]);
  });
});
