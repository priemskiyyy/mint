import type { Form } from "@priemskiyyy/mint/tools";
import type { Beginning } from "src/types/Beginning";
import type { KnownKind } from "src/types/KnownKind";
import { isOwn } from "src/utils/isOwn";

/** What the IDs of these kinds begin with, today and before. The longest is first, because `team_` is the beginning of `team_member_`, too. */
export const listBeginnings = (kinds: KnownKind[]): Beginning[] => {
  const all = new Map<string, Form[]>();

  for (const { declared } of kinds) {
    if (declared.prefix === "") {
      continue;
    }

    for (const look of [declared, ...declared.was]) {
      // Whoever makes the others writes the "_" into the prefix.
      const beginning = isOwn(look) ? `${look.prefix}_` : look.prefix;

      all.set(beginning, [...(all.get(beginning) ?? []), look.form]);
    }
  }

  return Array.from(all, ([beginning, forms]) => ({
    beginning,
    forms,
  })).toSorted((one, other) => other.beginning.length - one.beginning.length);
};
