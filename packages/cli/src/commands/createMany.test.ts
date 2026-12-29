import { ids } from "src/ids.fixture";
import { type } from "src/type.fixture";
import { expect, test } from "vitest";

const app = { modules: { "src/ids.ts": { ids } } };

test("one ID, or as many as you want", async () => {
  const { code, out } = await type("create folder", app);

  expect(code).toBe(0);
  expect(ids.folder.is(out)).toBe(true);

  const many = await type("create user --runs 500", app);
  const all = many.out.split("\n");

  expect(new Set(all).size).toBe(500);
  expect(all.every(ids.user.is)).toBe(true);
});

test("only a kind whose IDs we make", async () => {
  for (const line of ["create", "create customer", "create toString"]) {
    expect(await type(line, app)).toMatchObject({
      code: 2,
      err: "Which kind? We make folder, user, note, device.",
    });
  }
});
