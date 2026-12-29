import type { Form } from "@priemskiyyy/mint/tools";
import type { Look } from "src/types/Look";

const WORDS: { [One in Form]: (prefix: string) => string } = {
  typeid: (prefix) => `"${prefix}_" and 26 signs`,
  hex: (prefix) => `"${prefix}_" and 32 hex signs`,
  foreign: (prefix) => `"${prefix}" and what somebody else puts behind it`,
  uuid: () => "a bare UUID",
  number: () => "a number",
};

/** How IDs of this look are written, in words. */
export const describeLook = ({ form, prefix }: Look) => WORDS[form](prefix);
