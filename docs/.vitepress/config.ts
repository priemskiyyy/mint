import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const repository = "https://github.com/priemskiyyy/mint";
const site = "https://priemskiyyy.github.io/mint/";

const description =
  "IDs that cannot be mixed up: one declaration gives each kind its type, its maker, its check, its schema, its route parameter and its column.";

const sidebar = [
  { text: "What Mint is", link: "/" },
  { text: "Getting started", link: "/getting-started" },
  { text: "Kinds of IDs", link: "/kinds" },
  { text: "IDs you have already", link: "/renaming" },
  { text: "Schemas", link: "/schemas" },
  { text: "Hono", link: "/hono" },
  { text: "Effect", link: "/effect" },
  { text: "Drizzle", link: "/drizzle" },
  { text: "Testing", link: "/testing" },
  { text: "The command", link: "/command-line" },
  { text: "ESLint", link: "/eslint" },
  { text: "Inside a library", link: "/libraries" },
  { text: "Troubleshooting", link: "/troubleshooting" },
  { text: "What was checked", link: "/verification" },
];

/** A page of a package is its README, and has to be in the text for agents as it is on the site. */
const INCLUDE = /<!--@include: (.+?)#page-->/g;
const PAGE = /<!-- #region page -->\n([\s\S]+?)<!-- #endregion page -->/;

const readPage = async (file: string) => {
  let source = await readFile(file, "utf8");

  for (const [include, from = ""] of source.matchAll(INCLUDE)) {
    const readme = await readFile(path.join(path.dirname(file), from), "utf8");
    const [, page] = readme.match(PAGE) ?? [];

    if (page === undefined) {
      throw new Error(`${from} has no region that is called "page".`);
    }

    source = source.replace(include, () => page.trim());
  }

  return source;
};

/** The whole documentation as text, for coding agents. */
const writeForAgents = async (from: string, to: string) => {
  const pages = await Promise.all(
    sidebar.map(async ({ link, text }) => {
      const file = link === "/" ? "/index" : link;
      const source = await readPage(path.join(from, `${file}.md`));
      const [, summary = ""] = source.match(/^description: "(.+)"$/m) ?? [];

      return { text, summary, source, url: `${site}${link.slice(1)}` };
    }),
  );

  const list = pages.map(
    ({ summary, text, url }) => `- [${text}](${url}): ${summary}`,
  );

  await writeFile(
    path.join(to, "llms.txt"),
    ["# Mint", `> ${description}`, "## Docs", list.join("\n"), ""].join("\n\n"),
  );
  await writeFile(
    path.join(to, "llms-full.txt"),
    pages.map(({ source, url }) => `<!-- ${url} -->\n${source}`).join("\n\n"),
  );
};

export default defineConfig({
  // The site is served from a GitHub Pages project path, locally as well as deployed.
  base: "/mint/",
  lang: "en-US",
  title: "Mint",
  description,
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/mint/favicon.svg" }],
    ["meta", { name: "theme-color", content: "#14532d" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Mint" }],
  ],
  sitemap: { hostname: site },
  vite: {
    resolve: {
      alias: { src: fileURLToPath(new URL(".", import.meta.url)) },
    },
  },
  transformHead: ({ pageData }) => {
    const page = pageData.relativePath
      .replace(/\.md$/, "")
      .replace(/^index$/, "");

    const url = `${site}${page}`;

    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { property: "og:title", content: pageData.title }],
      ["meta", { property: "og:description", content: pageData.description }],
    ];
  },
  buildEnd: async ({ outDir, srcDir }) => {
    await writeFile(
      path.join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`,
    );
    await writeForAgents(srcDir, outDir);
  },
  cleanUrls: true,
  themeConfig: {
    logo: { src: "/favicon.svg", alt: "" },
    socialLinks: [{ icon: "github", link: repository }],
    editLink: { pattern: `${repository}/edit/main/docs/:path` },
    sidebar,
    search: { provider: "local" },
    outline: { level: [2, 3] },
    footer: { message: "Released under the MIT License." },
  },
});
