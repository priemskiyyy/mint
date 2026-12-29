import type { OwnForm } from "@priemskiyyy/mint/tools";
import { quoteText } from "src/sql/quoteText";
import { FORMS } from "src/sql/FORMS";
import type { OwnLook } from "src/types/OwnLook";

/** The signs that are not free: the version of the UUID and its variant, and the first of 26. */
const FIXED: { [Form in OwnForm]: [number, string][] } = {
  hex: [
    [12, "7"],
    [16, "89ab"],
  ],
  typeid: [
    [0, "01234567"],
    [10, "ef"],
    [13, "89abrstv"],
  ],
};

/** Whether a column holds an ID of this look, as an expression of SQL. It is true for the same texts that `parse` takes. */
export const writeCheck = (name: string, { form, prefix }: OwnLook) => {
  const { length, signs } = FORMS[form];
  const start = prefix.length + 2;

  return [
    `length(${name}) = ${prefix.length + 1 + length}`,
    `substr(${name}, 1, ${prefix.length + 1}) = ${quoteText(`${prefix}_`)}`,
    // Nothing is left when every sign may be there.
    `ltrim(substr(${name}, ${start}), '${signs}') = ''`,
    ...FIXED[form].map(
      ([place, signs]) =>
        `ltrim(substr(${name}, ${start + place}, 1), '${signs}') = ''`,
    ),
  ].join(" AND ");
};
