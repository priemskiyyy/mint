/** `1 ID`, `1,200 IDs` and `4 processes`. */
export const count = (amount: number, one: string) => {
  if (amount === 1) {
    return `1 ${one}`;
  }

  return `${amount.toLocaleString("en")} ${one}${one.endsWith("s") ? "es" : "s"}`;
};
