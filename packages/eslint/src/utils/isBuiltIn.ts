import type { Program, Symbol } from "typescript";

/** Whether JavaScript brings something itself, such as a promise and the functions of a list. */
export const isBuiltIn = (symbol: Symbol | undefined, program: Program) =>
  symbol?.declarations?.some((declaration) =>
    program.isSourceFileDefaultLibrary(declaration.getSourceFile()),
  ) ?? false;
