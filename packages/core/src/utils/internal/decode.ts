import { SIGNS } from "src/utils/constants/SIGNS";

/** The way back from `encode`, for 26 signs that were checked. */
export const decode = (signs: string) => {
  let digits = "";
  let rest = 0;
  // The two zeros in front belong to nobody.
  let bits = -2;

  for (const sign of signs) {
    rest = rest * 32 + SIGNS.indexOf(sign);
    bits += 5;

    while (bits >= 4) {
      bits -= 4;

      const digit = Math.floor(rest / 2 ** bits);

      digits += digit.toString(16);
      rest -= digit * 2 ** bits;
    }
  }

  return digits;
};
