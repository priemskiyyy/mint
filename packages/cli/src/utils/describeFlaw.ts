import type { Form, OwnForm } from "@priemskiyyy/mint/tools";
import { FORMS } from "src/sql/FORMS";

type Rules = {
  /** Why a sign cannot be one of them. */
  strange: (sign: string) => string;
  readVersion: (tail: string) => number;
};

const RULES: { [One in OwnForm]: Rules } = {
  typeid: {
    strange: (sign) =>
      `"${sign}" is in no ID. The letters i, l, o and u are left out, because people read them as something else.`,
    // It is in the first four of the five bits of this sign.
    readVersion: (tail) =>
      Math.floor(FORMS.typeid.signs.indexOf(tail.charAt(10)) / 2),
  },
  hex: {
    strange: (sign) =>
      `"${sign}" is no hex sign. Those are the digits and the letters a to f.`,
    readVersion: (tail) => FORMS.hex.signs.indexOf(tail.charAt(12)),
  },
};

/** The longest that `foreign()` takes. */
const LIMIT = 255;

const describeForeign = (tail: string) => {
  if (tail === "") {
    return "Behind the prefix is nothing.";
  }

  if (tail.length > LIMIT) {
    return `Behind the prefix are ${tail.length} signs, and there may be ${LIMIT}.`;
  }

  return "There is a sign that is not plain ASCII in it.";
};

/** Of two forms with one prefix, the longer text is meant to be hex. */
const guessForm = (tail: string, forms: Form[]): OwnForm => {
  if (!forms.includes("hex")) {
    return "typeid";
  }

  if (!forms.includes("typeid") || tail.length > FORMS.typeid.length) {
    return "hex";
  }

  return "typeid";
};

/** What is wrong behind the prefix of an ID that `parse` refuses. The first reason is enough, because the others follow from it. */
export const describeFlaw = (tail: string, forms: Form[]) => {
  if (forms.includes("foreign")) {
    return describeForeign(tail);
  }

  if (tail !== tail.toLowerCase()) {
    return "It has capitals. An ID has one spelling, in small letters.";
  }

  const form = guessForm(tail, forms);
  const { length, signs } = FORMS[form];
  const { strange, readVersion } = RULES[form];

  if (form === "typeid" && /^[0-9a-f]{32}$/.test(tail)) {
    return "It has 32 hex signs, and this kind is not written in hex.";
  }

  if (tail.length !== length) {
    const reason =
      tail.length < length ? "It is cut off." : "Something else hangs on it.";

    return `Behind the prefix are ${tail.length} signs, and there have to be ${length}. ${reason}`;
  }

  const sign = Array.from(tail).find((one) => !signs.includes(one));

  if (sign !== undefined) {
    return strange(sign);
  }

  if (form === "typeid" && tail >= "8") {
    return "It is too large for a UUID. The first sign goes up to 7.";
  }

  const version = readVersion(tail);

  if (version !== 7) {
    return `The UUID in it is of version ${version} and not 7, so it has no time in it, and Mint did not make it. When all the others are like that, declare the kind with \`foreign()\`.`;
  }

  return "The UUID in it is none, because its variant is wrong.";
};
