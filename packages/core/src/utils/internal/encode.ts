import { SIGNS } from "src/utils/constants/SIGNS";

/** The 32 digits of a UUID as 26 signs. Five bits at a time and by hand, because Hermes is slow with BigInt, and an old one has none. */
export const encode = (digits: string) => {
  let signs = "";
  let rest = 0;
  // 128 bits stand in 130, so two zeros come first.
  let bits = 2;

  for (const digit of digits) {
    rest = rest * 16 + Number.parseInt(digit, 16);
    bits += 4;

    if (bits >= 5) {
      bits -= 5;

      const sign = Math.floor(rest / 2 ** bits);

      signs += SIGNS.charAt(sign);
      rest -= sign * 2 ** bits;
    }
  }

  return signs;
};
