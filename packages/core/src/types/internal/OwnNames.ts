import type { Declarations } from "src/types/Declarations";
import type { BeginningOf } from "src/types/internal/BeginningOf";

/** Every beginning of ours, and which kind has it. Two kinds that begin the same way end up under one key, and its type is both of their names. */
export type OwnNames<Kinds extends Declarations> = {
  [Name in keyof Kinds & string as BeginningOf<Kinds[Name]>]: Name;
};
