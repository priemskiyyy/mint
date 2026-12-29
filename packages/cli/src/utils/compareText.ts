/** By the signs and not by the language, so the order is the same on every computer. */
export const compareText = (one: string, other: string) => {
  if (one < other) {
    return -1;
  }

  if (one > other) {
    return 1;
  }

  return 0;
};
