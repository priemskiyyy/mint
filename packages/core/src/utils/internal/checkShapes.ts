import { MintError } from "src/errors/MintError";
import type { Form } from "src/types/Form";
import type { Shape } from "src/types/internal/Shape";
import { RESERVED } from "src/utils/constants/RESERVED";
import { listSpellings } from "src/utils/internal/listSpellings";

/** What the IDs of a kind begin with, and who says so. */
type Claim = {
  name: string;
  form: Form;
  beginning: string;
  /** Whether it stands in `was`. */
  isOld: boolean;
};

const OURS = /^[a-z](?:[a-z_]{0,61}[a-z])?$/;
const FOREIGN = /^[!-~]{1,64}$/;

const refusePrefix = (name: string, prefix: string, rule: string) =>
  new MintError(
    "bad prefix",
    `"${prefix}" of ${name} is no prefix. It has to be ${rule}.`,
  );

const listForeignClaims = ({ name, prefix }: Shape): Claim[] => {
  if (!FOREIGN.test(prefix)) {
    throw refusePrefix(
      name,
      prefix,
      '1 to 64 visible signs, written as the service writes it, such as "cus_"',
    );
  }

  return [{ name, form: "foreign", beginning: prefix, isOld: false }];
};

const listOwnClaims = (shape: Shape): Claim[] =>
  listSpellings(shape).map(({ form, prefix }, at) => {
    if (!OURS.test(prefix)) {
      throw refusePrefix(
        shape.name,
        prefix,
        '1 to 63 letters from a to z, with "_" only between them, such as "usr". The "_" behind it comes by itself',
      );
    }

    return {
      name: shape.name,
      form,
      beginning: `${prefix}_`,
      isOld: at > 0,
    };
  });

/** What each form begins with. A new form does not compile here until it says so. */
const CLAIMS = {
  typeid: listOwnClaims,
  hex: listOwnClaims,
  foreign: listForeignClaims,
  uuid: () => [],
  number: () => [],
} satisfies { [One in Form]: (shape: Shape) => Claim[] };

const isClash = (one: Claim, other: Claim) => {
  // One kind may have both forms of one prefix: `{ prefix: "usr", was: [hex("usr")] }`.
  if (one.beginning === other.beginning) {
    return one.name !== other.name || one.form === other.form;
  }

  // Ours are cut at the last underscore, so "team" beside "team_member" is fine. Those of others are not cut.
  if (one.form !== "foreign" && other.form !== "foreign") {
    return false;
  }

  return (
    one.beginning.startsWith(other.beginning) ||
    other.beginning.startsWith(one.beginning)
  );
};

const describeClash = (one: Claim, other: Claim) => {
  if (one.name === other.name) {
    return `${one.name} has "${one.beginning}" twice. Take one of them out of \`was\`.`;
  }

  const advice = `nobody could tell ${other.name} and ${one.name} apart, because of "${other.beginning}" and "${one.beginning}". Give one of them another prefix.`;

  if (one.isOld || other.isOld) {
    return `${advice} An old one in \`was\` stays taken, because old IDs still come.`;
  }

  return advice;
};

const checkName = ({ name }: Shape) => {
  if (RESERVED.includes(name)) {
    throw new MintError(
      "name taken",
      `\`${name}\` is a function of Mint. Call the kind something else. Its prefix can stay.`,
    );
  }
};

/** Throws at two kinds that nobody could tell apart, before the first ID is made. */
export const checkShapes = (shapes: Shape[]) => {
  shapes.forEach(checkName);

  const seen: Claim[] = [];

  for (const claim of shapes.flatMap((shape) => CLAIMS[shape.form](shape))) {
    const other = seen.find((one) => isClash(claim, one));

    if (other !== undefined) {
      throw new MintError("prefix taken", describeClash(claim, other));
    }

    seen.push(claim);
  }
};
