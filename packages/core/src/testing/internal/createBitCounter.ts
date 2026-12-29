/** Where the drawn part begins in the 32 digits: the variant, whose first two bits are always the same. */
const FIRST = 16;
const FIXED = 2;

/** Counts how often each drawn bit is set. Good ones are set in half of all IDs, give or take what chance does. */
export const createBitCounter = () => {
  const set = new Float64Array(64 - FIXED);
  let all = 0;

  return {
    add: (digits: string) => {
      const bits = Array.from(digits.slice(FIRST), (digit) =>
        Number.parseInt(digit, 16).toString(2).padStart(4, "0"),
      ).join("");

      all += 1;

      set.forEach((count, at) => {
        if (bits.charAt(at + FIXED) === "1") {
          set[at] = count + 1;
        }
      });
    },
    /** The places that chance does not explain. */
    listStuck: () => {
      // Seven times the usual distance happens once in 390 billion bits.
      const most = 3.5 * Math.sqrt(all);

      return Array.from(set).flatMap((count, at) => {
        if (Math.abs(count - all / 2) <= most) {
          return [];
        }

        return [at];
      });
    },
  };
};
