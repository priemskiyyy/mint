import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import { attack, fuzz, listWrong } from "@priemskiyyy/mint/testing";
import { Hono } from "hono";
import type { Context } from "hono";
import { hc } from "hono/client";
import { header, hono, param, query } from "src/index";
import { describe, expect, test } from "vitest";

const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr", hex("usr")] },
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});

const owner = ids.either("user", "customer");

const app = new Hono()
  .onError(({ message }) => new Response(message, { status: 500 }))
  .get("/folders/:folder", param("folder", ids.folder), (context) =>
    context.json(context.req.valid("param"), 200),
  )
  .get(
    "/folders/:folder/users/:user",
    param("folder", ids.folder),
    param("user", ids.user),
    (context) => context.json(context.req.valid("param"), 200),
  )
  .get(
    "/both/:folder/:user",
    param({ folder: ids.folder, user: ids.user }),
    (context) => context.json(context.req.valid("param"), 200),
  )
  .get("/invoices/:invoice{[0-9]+}", param("invoice", ids.invoice), (context) =>
    context.json(context.req.valid("param"), 200),
  )
  .get("/owners/:owner?", param("owner", owner), (context) =>
    context.json(context.req.valid("param"), 200),
  )
  .get("/wrong/:user", param("folder", ids.folder), (context) =>
    context.text("never"),
  )
  .get("/search", query("in", ids.folder), (context) =>
    context.json(context.req.valid("query"), 200),
  )
  .get(
    "/filter",
    query("in", ids.folder),
    query.optional({ user: ids.user, device: ids.device }),
    (context) => context.json(context.req.valid("query"), 200),
  )
  .get("/team", header("x-Folder", ids.folder), (context) =>
    context.json(context.req.valid("header"), 200),
  )
  .get("/maybe", header.optional("x-folder", ids.folder), (context) =>
    context.json(context.req.valid("header"), 200),
  );

const ask = async (path: string, headers: { [name: string]: string } = {}) => {
  const response = await app.request(path, { headers });
  const text = await response.text();
  const body: unknown = text.startsWith("{") ? JSON.parse(text) : text;

  return { status: response.status, body };
};

const [folder, user] = [ids.folder.create(), ids.user.create()];

describe("param", () => {
  test("gives the ID to the route", async () => {
    expect(await ask(`/folders/${folder}`)).toEqual({
      status: 200,
      body: { folder },
    });
  });

  test("a wrong one is a page that is not there", async () => {
    for (const wrong of [user, folder.toUpperCase(), "1", `${folder}0`]) {
      expect(await ask(`/folders/${wrong}`)).toEqual({
        status: 404,
        body: { status: "notFound" },
      });
    }
  });

  test("two checks in one route keep both, and one check can have two", async () => {
    for (const path of [
      `/folders/${folder}/users/${user}`,
      `/both/${folder}/${user}`,
    ]) {
      expect(await ask(path)).toEqual({ status: 200, body: { folder, user } });
    }

    expect((await ask(`/folders/${folder}/users/${folder}`)).status).toBe(404);
    expect((await ask(`/folders/${user}/users/${user}`)).status).toBe(404);
    expect((await ask(`/both/${folder}/${folder}`)).status).toBe(404);
  });

  test("an old spelling arrives as the new one", async () => {
    expect(await ask(`/both/${folder}/usr_01h2xcejqtf2nbrexx3vqjhp41`)).toEqual(
      {
        status: 200,
        body: { folder, user: "mbr_01h2xcejqtf2nbrexx3vqjhp41" },
      },
    );
  });

  test("a number arrives as a number", async () => {
    expect(await ask("/invoices/42")).toEqual({
      status: 200,
      body: { invoice: 42 },
    });
    expect((await ask("/invoices/042")).status).toBe(404);
  });

  test("one of a few kinds, and an address without any", async () => {
    expect((await ask(`/owners/${user}`)).body).toEqual({ owner: user });
    expect((await ask("/owners/cus_Nf12")).body).toEqual({ owner: "cus_Nf12" });
    expect((await ask(`/owners/${folder}`)).status).toBe(404);
    expect((await ask("/owners")).status).toBe(404);
  });

  test("a name that the route does not have is said, and is no 404 for ever", async () => {
    expect(await ask(`/wrong/${user}`)).toEqual({
      status: 500,
      body: 'Mint: the route "/wrong/:user" has no ":folder", so `param("folder", …)` would refuse every request. Give both the same name.',
    });
  });

  test("a name without a kind is said when the app starts", () => {
    const forget: unknown[] = ["folder"];

    expect(() => {
      Reflect.apply(param, undefined, forget);
    }).toThrowErrorMatchingInlineSnapshot(
      `[TypeError: Mint: "folder" needs a kind, such as ids.folder, so that it is known what to look for.]`,
    );
  });
});

describe("query", () => {
  test("gives the ID to the route", async () => {
    expect(await ask(`/search?in=${folder}`)).toEqual({
      status: 200,
      body: { in: folder },
    });
  });

  test("a wrong one is a mistake of whoever asks", async () => {
    expect(await ask(`/search?in=${user}`)).toEqual({
      status: 400,
      body: { status: "badId", name: "in", because: "another kind" },
    });
    expect(await ask("/search")).toEqual({
      status: 400,
      body: { status: "badId", name: "in", because: "not a string" },
    });
    expect(await ask("/search?in=")).toEqual({
      status: 400,
      body: { status: "badId", name: "in", because: "broken" },
    });
  });

  test("nobody can say which of two is meant", async () => {
    expect(await ask(`/search?in=${folder}&in=${folder}`)).toEqual({
      status: 400,
      body: { status: "badId", name: "in", because: "not a string" },
    });
    expect((await ask(`/search?in=${folder}&in=1`)).status).toBe(400);
  });

  test("an optional one may be missing, and may not be wrong", async () => {
    const device = ids.device.create();

    expect((await ask(`/filter?in=${folder}`)).body).toEqual({ in: folder });
    expect(
      (await ask(`/filter?in=${folder}&user=${user}&device=${device}`)).body,
    ).toEqual({ in: folder, user, device });
    expect((await ask(`/filter?in=${folder}&user=${folder}`)).body).toEqual({
      status: "badId",
      name: "user",
      because: "another kind",
    });
  });
});

describe("header", () => {
  test("gives the ID to the route, however its name is written", async () => {
    expect(await ask("/team", { "X-FOLDER": folder })).toEqual({
      status: 200,
      body: { "x-Folder": folder },
    });
  });

  test("a wrong one and a missing one are refused", async () => {
    expect(await ask("/team", { "x-folder": user })).toEqual({
      status: 400,
      body: { status: "badId", name: "x-Folder", because: "another kind" },
    });
    expect((await ask("/team")).status).toBe(400);
  });

  test("an optional one may be missing", async () => {
    expect(await ask("/maybe")).toEqual({ status: 200, body: {} });
    expect((await ask("/maybe", { "x-folder": folder })).body).toEqual({
      "x-folder": folder,
    });
    expect((await ask("/maybe", { "x-folder": user })).status).toBe(400);
  });
});

describe("law 7: the same verdict as `parse`", () => {
  const places = {
    param: async (value: unknown) =>
      (await ask(`/folders/${encodeURIComponent(`${String(value)}`)}`))
        .status === 200,
    query: async (value: unknown) =>
      (await ask(`/search?in=${encodeURIComponent(`${String(value)}`)}`))
        .status === 200,
  };

  test.each(Object.entries(places))("%s", async (_, takes) => {
    expect(
      await attack({ ids, kind: "folder", onlyText: true, takes }),
    ).toEqual([]);
    expect(await fuzz({ ids, kind: "folder", runs: 2000, takes })).toEqual([]);
  });

  test("a header, for every text that a header can hold", async () => {
    for (const { what, value } of listWrong({
      ids,
      kind: "folder",
      onlyText: true,
    })) {
      const text = `${String(value)}`;

      // `fetch` takes the blanks off a header, and refuses what is no Latin letter or ends the line.
      if (!/^[!-~](?:[ -~]*[!-~])?$/.test(text)) {
        continue;
      }

      expect((await ask("/team", { "x-folder": text })).status, what).toBe(400);
    }
  });
});

test("your own words for a refusal", async () => {
  type AppEnv = { Variables: { app: string } };

  const own = hono({
    notFound: (context: Context<AppEnv, string>) =>
      context.json({ error: `There is nothing in ${context.get("app")}` }, 410),
    badRequest: (context, { name, because }) =>
      context.json({ error: `${name} is ${because}` }, 422),
  });

  const shop = new Hono<AppEnv>()
    .use(async (context, next) => {
      context.set("app", "the shop");
      await next();
    })
    .get("/:folder", own.param("folder", ids.folder), (context) =>
      context.json({ isFound: true }, 200),
    )
    .get("/", own.query("in", ids.folder), (context) =>
      context.json({ isFound: true }, 200),
    );

  const client = hc<typeof shop>("http://shop.test", {
    fetch: (...request: Parameters<typeof shop.request>) =>
      shop.request(...request),
  });

  const lost = await client[":folder"].$get({ param: { folder: "1" } });
  const wrong = await client.index.$get({ query: { in: user } });

  expect([lost.status, await lost.json()]).toEqual([
    410,
    { error: "There is nothing in the shop" },
  ]);
  expect([wrong.status, await wrong.json()]).toEqual([
    422,
    { error: "in is another kind" },
  ]);
});
