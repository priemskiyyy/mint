import { mint, number } from "@priemskiyyy/mint";
import type { Id } from "@priemskiyyy/mint";
import { Hono } from "hono";
import type { Context } from "hono";
import { hc } from "hono/client";
import type { InferResponseType } from "hono/client";
import { header, hono, param, query } from "src/index";

const ids = mint({ kinds: { folder: "fol", user: "usr", invoice: number() } });

const wantsFolder = (id: Id<"folder">) => id;
const wantsUser = (id: Id<"user">) => id;

const app = new Hono<{ Variables: { ada: Id<"user"> } }>()
  .get(
    "/folders/:folder/:user",
    param({ folder: ids.folder, user: ids.user }),
    query("in", ids.folder),
    query.optional("by", ids.user),
    header("x-invoice", ids.invoice),
    (context) => {
      const { folder, user } = context.req.valid("param");
      const { in: parent, by } = context.req.valid("query");
      const { "x-invoice": invoice } = context.req.valid("header");

      wantsFolder(folder);
      wantsFolder(parent);
      wantsUser(user);
      wantsUser(context.get("ada"));
      // @ts-expect-error the two of one address cannot be mixed up
      wantsFolder(user);
      // @ts-expect-error nor one of the query
      wantsUser(parent);
      // @ts-expect-error an optional one may be missing
      wantsUser(by);
      // @ts-expect-error a number is no text
      wantsFolder(invoice);
      // @ts-expect-error nobody checked this one
      context.req.valid("json");

      return context.json({ folder, invoice }, 200);
    },
  )
  // @ts-expect-error `param` wants a kind, and not its name
  .get("/users/:user", param("user", "user"), (context) => context.text(""))
  // @ts-expect-error or what `parse` gives
  .get("/teams/:user", param("user", ids.user.parse), (context) => {
    return context.text("");
  });

const { ":folder": place } = hc<typeof app>("http://localhost").folders;
const { ":user": address } = place;

type Get = typeof address.$get;

export const lost: InferResponseType<Get, 404> = { status: "notFound" };
export const wrong: InferResponseType<Get, 400> = {
  status: "badId",
  name: "in",
  because: "another kind",
};

declare const good: InferResponseType<Get, 200>;

wantsFolder(good.folder);

// @ts-expect-error the client knows the kind, too
wantsUser(good.folder);

export const askWithout = () =>
  address.$get(
    // @ts-expect-error the query is missing
    { param: { folder: "", user: "" }, header: { "x-invoice": "" } },
  );

// @ts-expect-error an answer is what a route gives, and no plain object
hono({ notFound: () => ({ status: "gone" }) });

const own = hono({
  badRequest: (context, { because }) => context.json({ because }, 422),
});

export const other = new Hono().get(
  "/",
  own.query("in", ids.folder),
  (context) => context.json({}, 200),
);

const otherClient = hc<typeof other>("http://localhost");

export const askOther = async () => {
  const response = await otherClient.index.$get({ query: { in: "" } });

  // @ts-expect-error it is 422 now
  return response.status === 400;
};

hono({
  notFound: (context: Context<{ Variables: { language: "de" | "en" } }>) => {
    const language: "de" | "en" = context.get("language");

    // @ts-expect-error no middleware has set this one
    context.get("team");

    return context.json({ language }, 404);
  },
});
