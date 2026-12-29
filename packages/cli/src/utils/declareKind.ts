import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import type { Declarations, Spec } from "@priemskiyyy/mint";
import type { Form, OwnForm } from "@priemskiyyy/mint/tools";
import type { KnownKind } from "src/types/KnownKind";
import type { Look } from "src/types/Look";
import type { OwnLook } from "src/types/OwnLook";
import { describeKind } from "src/utils/describeKind";

type Old = Spec<"hex"> | string;

const DECLARE: {
  [One in Form]: (prefix: string, was: Old[]) => Declarations[string];
} = {
  typeid: (prefix, was) => ({ prefix, was }),
  hex: (prefix, was) => ({ ...hex(prefix), was }),
  foreign,
  uuid,
  number,
};

const DECLARE_OLD: { [One in OwnForm]: (prefix: string) => Old } = {
  typeid: (prefix) => prefix,
  hex,
};

const declare = ({ form, prefix }: Look, was: OwnLook[]) =>
  DECLARE[form](
    prefix,
    was.map((look) => DECLARE_OLD[look.form](look.prefix)),
  );

/** The line for `mint({ kinds })` that a kind needs. When it does not fit beside the other kinds, Mint says so here, and not when the rows have moved. */
export const declareKind = (
  kinds: KnownKind[],
  { name, look, was }: { name: string; look: OwnLook; was: OwnLook[] },
) => {
  const others = kinds.filter(({ declared }) => declared.name !== name);

  mint({
    kinds: {
      ...Object.fromEntries(
        others.map(({ declared }) => [
          declared.name,
          declare(declared, declared.was),
        ]),
      ),
      [name]: declare(look, was),
    },
  });

  return describeKind(name, look, was);
};
