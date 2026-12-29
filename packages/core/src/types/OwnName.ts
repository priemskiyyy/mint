import type { AnyIds } from "src/types/AnyIds";

/** The names of the kinds whose IDs we make. */
export type OwnName<All extends AnyIds> = {
  [Name in keyof All & string]: All[Name] extends { create: () => string }
    ? Name
    : never;
}[keyof All & string];
