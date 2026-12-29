import type { Declarations } from "src/types/Declarations";
import type { ForeignBeginningOf } from "src/types/internal/ForeignBeginningOf";

/** Every beginning of somebody else, and which kind has it. */
export type ForeignNames<Kinds extends Declarations> = {
  [Name in keyof Kinds & string as ForeignBeginningOf<Kinds[Name]>]: Name;
};
