import { ids, makers } from "src/laws/ids.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { readMint } from "src/utils/internal/readMint";
import { expect, test } from "vitest";

const { kinds } = readMint(ids);

test.each(makers)(
  "law 2: an ID of $name never passes for another",
  ({ name, create }) => {
    for (let run = 0; run < RUNS / 5; run += 1) {
      const id = create();

      const takers = kinds.flatMap((kind) => {
        if (kind.parse(id).status === "invalid" && !kind.is(id)) {
          return [];
        }

        return [kind.name];
      });

      expect(takers, id).toEqual([name]);
    }
  },
);

test("whoever swaps two IDs hears that, and not that one is broken", () => {
  for (const { name, prefix, create } of makers) {
    const id = create();

    const others = kinds.filter(
      (kind) => kind.name !== name && kind.prefix !== "" && prefix !== "",
    );

    for (const other of others) {
      expect(other.parse(id), `${name} as ${other.name}`).toEqual({
        status: "invalid",
        because: "another kind",
      });
    }
  }
});

test("`which` finds the kind of every ID that has a prefix", () => {
  for (const { name, prefix, create } of makers) {
    const id = create();

    if (prefix === "") {
      expect(ids.which(id)).toEqual({ status: "invalid" });
    } else {
      expect(ids.which(id)).toEqual({ status: "ok", kind: name, id });
    }
  }

  expect(ids.which("cus_Nf12")).toEqual({
    status: "ok",
    kind: "customer",
    id: "cus_Nf12",
  });

  expect(ids.which("price-(1).x")).toEqual({
    status: "ok",
    kind: "price",
    id: "price-(1).x",
  });
});

test("`which` says nothing about what it does not know", () => {
  for (const value of [
    "",
    "usr",
    "usr_",
    "cus_",
    "cus_ ",
    "team_member_",
    "toString_01h2xcejqtf2nbrexx3vqjhp41",
    "__proto___01h2xcejqtf2nbrexx3vqjhp41",
    42,
    "42",
    null,
    undefined,
    {},
    [ids.user.create()],
  ]) {
    expect(ids.which(value)).toEqual({ status: "invalid" });
  }
});
