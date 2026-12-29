import { mint, number, uuid } from "src/index";
import { ids, makers } from "src/laws/ids.fixture";
import { smuggle } from "src/laws/smuggle.fixture";
import { attack } from "src/testing/attack";
import { createWrong } from "src/testing/internal/createWrong";
import { listWrong } from "src/testing/listWrong";
import { describe, expect, test } from "vitest";

describe("attack", () => {
  test.each(makers)("finds nothing at `is` of $name", async ({ name, is }) => {
    expect(
      await attack({ ids, kind: smuggle<"user">(name), takes: is }),
    ).toEqual([]);
  });

  test("does not blame a check for two kinds of bare UUIDs", async () => {
    const devices = mint({ kinds: { device: uuid(), session: uuid() } });

    expect(devices.device.is(devices.session.create())).toBe(true);
    expect(
      await attack({ ids: devices, kind: "device", takes: devices.device.is }),
    ).toEqual([]);
  });

  test("finds what a careless check takes", async () => {
    expect(
      await attack({
        ids,
        kind: "user",
        takes: (value) => /^usr_\w{26}$/i.test(`${String(value)}`),
      }),
    ).toEqual([
      "it takes an id in capitals",
      "it takes an id with one capital",
      "it takes an id that is too large",
      "it takes a letter that looks like a digit",
      "it takes an id around a uuid of version 4",
      "it takes a list with an id in it",
      "it takes an object that says it is one",
      "it takes a String object, made with new String(id)",
    ]);
  });

  test("finds code that asks only for a text", async () => {
    expect(
      await attack({
        ids,
        kind: "user",
        takes: (value) => typeof value === "string",
      }),
    ).toContain("it takes an id of another kind");
  });

  test("finds code that refuses everything", async () => {
    expect(await attack({ ids, kind: "user", takes: () => false })).toEqual([
      "it refuses a good id",
    ]);
  });

  test("waits for an answer, and asks one after the other", async () => {
    let open = 0;
    let most = 0;

    const problems = await attack({
      ids,
      kind: "user",
      takes: async (value) => {
        open += 1;
        most = Math.max(most, open);
        await Promise.resolve();
        open -= 1;

        return ids.user.is(value);
      },
    });

    expect(problems).toEqual([]);
    expect(most).toBe(1);
  });

  test("sends only text to an address", async () => {
    const seen: unknown[] = [];

    await attack({
      ids,
      kind: "user",
      onlyText: true,
      takes: (value) => {
        seen.push(value);

        return ids.user.is(value);
      },
    });

    expect(seen.length).toBeGreaterThan(20);
    expect(seen.filter((value) => typeof value !== "string")).toEqual([]);
  });

  test("needs a kind whose IDs we make", async () => {
    await expect(
      attack({
        ids,
        kind: smuggle<"user">("customer"),
        takes: () => false,
      }),
    ).rejects.toThrowErrorMatchingInlineSnapshot(
      `[TypeError: Mint: "customer" is no kind whose IDs we make, so there is no good one to begin with. These are: user, team, member, old, moved, back, device.]`,
    );
  });

  test("works with a single kind", async () => {
    const one = mint({ kinds: { user: "usr", invoice: number() } });

    expect(
      await attack({ ids: one, kind: "user", takes: one.user.is }),
    ).toEqual([]);
  });
});

describe("listWrong", () => {
  test("gives every wrong value a name of its own, apart from the kinds", () => {
    const names = listWrong({ ids, kind: "user" }).map(({ what }) => what);

    const rest = names.filter((what) => what !== "an id of another kind");

    // An ID of each other kind that has one: six of ours and two of theirs.
    expect(names.length - rest.length).toBe(8);
    expect(new Set(rest).size).toBe(rest.length);
  });

  test("leaves out what is no mistake in that form", () => {
    const names = listWrong({ ids, kind: "old" }).map(({ what }) => what);

    // There are no digits that look alike in hex, and no sign that is too large.
    expect(names).not.toContain("an id that is too large");
  });

  test("leaves out a letter of another alphabet where there is no such letter", () => {
    const names = createWrong(
      { prefix: "b" },
      "b_0188b7447878b7bb83bbd144288881b1",
      [],
    ).map(([what]) => what);

    expect(names).not.toContain(
      "a letter of another alphabet that looks the same",
    );
  });

  test("gives only text for an address", () => {
    expect(
      listWrong({ ids, kind: "user", onlyText: true }).filter(
        ({ value }) => typeof value !== "string",
      ),
    ).toEqual([]);
  });
});
