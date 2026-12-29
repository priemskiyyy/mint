import type { OwnForm } from "@priemskiyyy/mint/tools";

/** What stands behind the prefix: how many signs there are, how many bits one of them has, and which ones there are. The place of a sign is its number. */
export const FORMS: {
  [Form in OwnForm]: { length: number; bits: number; signs: string };
} = {
  hex: { length: 32, bits: 4, signs: "0123456789abcdef" },
  typeid: { length: 26, bits: 5, signs: "0123456789abcdefghjkmnpqrstvwxyz" },
};
