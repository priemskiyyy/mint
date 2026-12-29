import type { OwnForm } from "@priemskiyyy/mint/tools";
import type { OwnLook } from "src/types/OwnLook";

type Write = (prefix: string) => string;

/** How each form is written in `was`, and how as what a kind has today. */
const FORMS: { [One in OwnForm]: { old: Write; today: Write } } = {
  typeid: {
    old: (prefix) => `"${prefix}"`,
    today: (prefix) => `prefix: "${prefix}"`,
  },
  hex: {
    old: (prefix) => `hex("${prefix}")`,
    today: (prefix) => `...hex("${prefix}")`,
  },
};

/** A kind as it is written in `mint({ kinds })`, to be copied from the terminal. */
export const describeKind = (
  name: string,
  { form, prefix }: OwnLook,
  was: OwnLook[],
) => {
  const old = was.map((look) => FORMS[look.form].old(look.prefix)).join(", ");

  return `${name}: { ${FORMS[form].today(prefix)}, was: [${old}] }`;
};
