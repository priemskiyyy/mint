# @priemskiyyy/mint-hono

<!-- #region page -->

IDs in Hono. A wrong one in an address, in a query or in a header never reaches your code. It belongs to [Mint](https://github.com/priemskiyyy/mint).

```ts
// src/ids.ts
import { mint } from "@priemskiyyy/mint";

export const ids = mint({ kinds: { folder: "fol", user: "usr", team: "tm" } });
```

```ts
// src/app.ts
import { header, param, query } from "@priemskiyyy/mint-hono";
import { Hono } from "hono";
import { ids } from "src/ids";

export const app = new Hono()
  .get("/folders/:folder", param("folder", ids.folder), (context) => {
    const { folder } = context.req.valid("param"); // Id<"folder">

    return context.json({ folder });
  })
  .get(
    "/search",
    header("x-team", ids.team),
    query.optional("by", ids.user),
    (context) => {
      const { "x-team": team } = context.req.valid("header"); // Id<"team">
      const { by } = context.req.valid("query"); // Id<"user"> | undefined

      return context.json({ team, by: by ?? null });
    },
  );
```

## What it answers

| Where                | Wrong or missing                              |
| -------------------- | --------------------------------------------- |
| `param`              | 404 with `{ status: "notFound" }`             |
| `query` and `header` | 400 with `{ status: "badId", name, because }` |

- **A wrong ID in the address is a page that is not there.** Say the same where the folder does not exist or belongs to somebody else, and the answer tells a stranger nothing.
- `because` is `"another kind"`, `"broken"`, `"not a string"` or, for a `number()`, `"not a number"`. That is for whoever wrote the request, and it repeats nothing of what was sent.
- The same name twice in the query is refused, because nobody can say which one is meant.
- An old spelling is read, and the new one goes on. A redirect is up to you.
- The client of Hono knows all of it: `response.status === 404` gives `{ status: "notFound" }`.

`param` throws when the route has no such name, because it would refuse every request then:

```text
Mint: the route "/folders/:id" has no ":folder", so `param("folder", …)` would refuse every request. Give both the same name.
```

## More than one

```ts
import { param } from "@priemskiyyy/mint-hono";
import { Hono } from "hono";
import { ids } from "src/ids";

export const members = new Hono().get(
  "/teams/:team/users/:user",
  param({ team: ids.team, user: ids.user }),
  (context) => {
    const { team, user } = context.req.valid("param");

    return context.json({ team, user });
  },
);
```

Two in a row work as well: `param("team", ids.team), param("user", ids.user)`.

Another `validator` of Hono for the same place comes first, and the IDs last: `validator("query", …), query("by", ids.user)`. Hono keeps only what the last one gives, and a check of Mint adds to what is there.

## Your own words

```ts
import { hono } from "@priemskiyyy/mint-hono";

export const { param, query, header } = hono({
  notFound: (context) => context.json({ error: "There is nothing here" }, 404),
  badRequest: (context, { name, because }) =>
    context.json({ error: `${name}: ${because}` }, 422),
});
```

The types of your answers go on to the client.

## A body

Every kind is a [Standard Schema](https://standardschema.dev), so a validator that takes one takes `ids.folder` as it is. In a `z.object`, use [`zod(ids.folder)`](https://github.com/priemskiyyy/mint/tree/main/packages/zod#readme).

The oldest Hono that is tested is 4.10.0, and the newest 5.0.5.

<!-- #endregion page -->

**Not published yet.**

## License

MIT
