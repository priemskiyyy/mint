import type { Declarations } from "src/types/Declarations";
import type { Found } from "src/types/Found";

/** The names of the kinds that have a prefix, so that a text says which of them it is. */
export type FindableName<Kinds extends Declarations> = Found<Kinds>["kind"];
