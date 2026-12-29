import type { Program, Type } from "typescript";
import { isBuiltIn } from "src/utils/isBuiltIn";

/** The properties of a type that somebody wrote, without those of JavaScript, such as the functions of a list. */
export const listOwnProperties = (type: Type, program: Program) =>
  type.getProperties().filter((property) => !isBuiltIn(property, program));
