import { Miniflare } from "miniflare";

/** The D1 of Cloudflare on this machine, new and empty. `stop` throws it away. */
export const startD1 = async () => {
  const miniflare = new Miniflare({
    workers: [
      {
        config: {
          name: "mint",
          compatibilityDate: "2026-12-01",
          env: { DB: { type: "d1", id: "mint" } },
          manifest: {
            mainModule: "worker.js",
            modulesRoot: "/",
            modules: {
              "worker.js": { type: "esm", contents: "export default {}" },
            },
          },
        },
      },
    ],
  });

  return {
    database: await miniflare.getD1Database("DB"),
    stop: () => miniflare.dispose(),
  };
};
