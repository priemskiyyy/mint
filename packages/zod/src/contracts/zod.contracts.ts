import { mint, number } from "@priemskiyyy/mint";
import type { Id } from "@priemskiyyy/mint";
import { zod } from "src/index";
import { z } from "zod";

const ids = mint({ kinds: { folder: "fol", user: "usr", invoice: number() } });

const wantsFolder = (id: Id<"folder">) => id;

const Row = z.object({
  folder: zod(ids.folder),
  owner: zod(ids.either("user", "folder")),
  invoice: zod(ids.invoice),
});

const row = Row.parse({});

wantsFolder(row.folder);

// @ts-expect-error it may be a user
wantsFolder(row.owner);

// @ts-expect-error a number is no text
wantsFolder(row.invoice);

export const input: z.input<typeof Row> = { folder: "", owner: "", invoice: 1 };

// @ts-expect-error a text that nobody checked is no ID
export const output: z.output<typeof Row> = input;

const Names = z.record(zod(ids.user), z.string());

const names = Names.parse({});

export const good = names[ids.user.create()];

// @ts-expect-error the key of another kind
export const wrong = names[ids.folder.create()];

// @ts-expect-error a schema is made of a kind
zod("folder");

// @ts-expect-error and not of its `parse`
zod(ids.folder.parse);
