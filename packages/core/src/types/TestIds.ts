import type { AnyIds } from "src/types/AnyIds";

/** The kinds of your app, and `make` on each of them that we make. */
export type TestIds<All extends AnyIds> = {
  [Name in keyof All]: All[Name] extends { create: () => infer One }
    ? All[Name] & {
        /** `make(1)` is always the same one, on every machine and in every run. */
        make: (count: number) => One;
      }
    : All[Name];
};
