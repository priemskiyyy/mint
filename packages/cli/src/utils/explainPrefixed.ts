import { hex, mint } from "@priemskiyyy/mint";
import type { Explained } from "src/types/Explained";
import type { KnownKind } from "src/types/KnownKind";
import { describeFlaw } from "src/utils/describeFlaw";
import { listBeginnings } from "src/utils/listBeginnings";

const refuse = (problem: string): Explained => ({
  status: "invalid",
  problem,
});

/** For an app that nobody showed us: every prefix may be right. */
const explainAlone = (text: string, prefix: string): Explained => {
  const { any } = mint({
    kinds: { any: { prefix, was: [hex(prefix)] } },
  });

  const parsed = any.parse(text);

  if (parsed.status === "invalid") {
    return refuse(
      describeFlaw(text.slice(prefix.length + 1), ["typeid", "hex"]),
    );
  }

  return {
    status: "ok",
    kinds: [],
    form: parsed.id === text ? "typeid" : "hex",
    id: text,
    isOld: false,
    made: any.at(parsed.id),
    uuid: any.uuid(parsed.id),
    same: [],
  };
};

/** A text with a prefix: which kind it is, or what is wrong with it. */
export const explainPrefixed = (
  text: string,
  kinds: KnownKind[],
): Explained => {
  for (const { kind, declared } of kinds) {
    const parsed = kind.parse(text);

    if (declared.prefix === "" || parsed.status === "invalid") {
      continue;
    }

    const id = `${parsed.id}`;

    return {
      status: "ok",
      kinds: [kind.name],
      form: declared.form,
      id,
      isOld: id !== text,
      made: kind.at?.(id) ?? null,
      uuid: kind.uuid?.(id) ?? null,
      same: [],
    };
  }

  const prefix = text.slice(0, Math.max(0, text.lastIndexOf("_")));

  if (kinds.length === 0 && /^[a-z](?:[a-z_]{0,61}[a-z])?$/.test(prefix)) {
    return explainAlone(text, prefix);
  }

  const all = listBeginnings(kinds);
  const meant = all.find(({ beginning }) => text.startsWith(beginning));

  if (meant !== undefined) {
    return refuse(
      describeFlaw(text.slice(meant.beginning.length), meant.forms),
    );
  }

  if (prefix === "" || all.length === 0) {
    return refuse(
      "This is no ID. It has no prefix, and is no UUID and no number.",
    );
  }

  return refuse(
    `None of your kinds begins with "${prefix}_". Yours begin with ${all.map(({ beginning }) => beginning).join(", ")}.`,
  );
};
