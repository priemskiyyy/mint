import type { Form } from "@priemskiyyy/mint/tools";
import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { explain } from "src/utils/explain";
import { findIds } from "src/utils/findIds";
import { formatTable } from "src/utils/formatTable";
import { listKinds } from "src/utils/listKinds";

const FORMS: { [One in Form]: string } = {
  typeid: "a TypeID",
  hex: "a prefix and 32 hex signs",
  uuid: "a bare UUID",
  foreign: "somebody else makes these",
  number: "a number",
};

export const explainId: Command = {
  words: ["id"],
  options: ["ids"],
  says: "which kind it is, when it was made and its UUID, or what is wrong with it",
  run: async ({ words: [text], options, io }) => {
    if (text === undefined) {
      throw new CommandError("Which ID?");
    }

    const yours = await findIds(options.ids, io);
    const kinds = yours === undefined ? [] : listKinds(yours.ids);
    const explained = explain(text, kinds);

    if (explained.status === "invalid") {
      return {
        text,
        data: { status: "invalid", text },
        problems: [explained.problem],
      };
    }

    const { form, id, isOld, made, uuid, same } = explained;

    const rows: [string, string][] = [
      ["kind", explained.kinds.join(" or ")],
      ["now", isOld ? `${id}` : ""],
      ["made", made?.toISOString() ?? ""],
      ["uuid", uuid ?? ""],
      ["same", same.join("\n        ")],
      ["form", FORMS[form]],
    ];

    return {
      text: `${text}\n\n${formatTable(rows.filter(([, value]) => value !== ""))}`,
      data: { ...explained, text },
    };
  },
};
