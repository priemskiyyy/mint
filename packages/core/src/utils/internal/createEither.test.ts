import { ids } from "src/laws/ids.fixture";
import { describe, expect, test } from "vitest";

const owner = ids.either("user", "team");

describe("either", () => {
  test("says which of them it is", () => {
    const user = ids.user.create();
    const team = ids.team.create();

    expect(owner.parse(user)).toEqual({ status: "ok", kind: "user", id: user });
    expect(owner.parse(team)).toEqual({ status: "ok", kind: "team", id: team });
    expect(owner.is(user)).toBe(true);
    expect(owner.keys({ [user]: 1, [team]: 2, x: 3 })).toEqual([user, team]);
  });

  test("refuses all others, and says why", () => {
    expect(owner.parse(ids.member.create())).toEqual({
      status: "invalid",
      because: "another kind",
    });
    expect(owner.parse("team_01h2xcejqtf2nbrexx3vqjhp4")).toEqual({
      status: "invalid",
      because: "broken",
    });
    expect(owner.parse(7)).toEqual({
      status: "invalid",
      because: "not a string",
    });
    expect(owner.is(ids.member.create())).toBe(false);
  });

  test("reads old spellings, as the kind does", () => {
    const either = ids.either("moved", "user");
    const old = "mvd_01h2xcejqtf2nbrexx3vqjhp41";

    expect(either.parse(old)).toEqual({
      status: "ok",
      kind: "moved",
      id: "mov_01h2xcejqtf2nbrexx3vqjhp41",
    });
    expect(either.is(old)).toBe(false);
  });

  test("is a schema", async () => {
    const { validate } = owner["~standard"];
    const user = ids.user.create();

    expect(await validate(user)).toEqual({ value: user });
    expect(await validate(ids.member.create())).toEqual({
      issues: [
        { message: "This is an ID of something else, and not of user or team" },
      ],
    });
  });
});
