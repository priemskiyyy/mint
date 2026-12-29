/** What any `mint()` gave, whatever its kinds. */
export type AnyIds = {
  which: (value: unknown) => object;
  either: (...names: never) => object;
};
