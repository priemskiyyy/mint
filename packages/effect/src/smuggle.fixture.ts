const believe = <Value>(value: unknown): value is Value => value !== believe;

/** What a cast or `JSON.parse` does: a value gets a type that nobody checked. */
export const smuggle = <Value>(value: unknown): Value => {
  if (believe<Value>(value)) {
    return value;
  }

  throw new Error("Nobody smuggles this one.");
};
