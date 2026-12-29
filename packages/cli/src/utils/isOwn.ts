import type { OwnForm } from "@priemskiyyy/mint/tools";
import type { Look } from "src/types/Look";
import type { OwnLook } from "src/types/OwnLook";

const OWN: { [One in OwnForm]: true } = { typeid: true, hex: true };

/** Whether Mint makes IDs that look like this, with a prefix in front. Only those can be in `was`. */
export const isOwn = (look: Look): look is OwnLook =>
  Object.hasOwn(OWN, look.form);
