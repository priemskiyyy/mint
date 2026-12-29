import { inspect } from "node:util";
import { MintError } from "@priemskiyyy/mint";
import { CommandError } from "src/utils/CommandError";

/** With the place where it happened, as a file may import a hundred others. What Mint refuses says enough itself. */
export const describeError = (error: unknown) => {
  if (error instanceof CommandError || error instanceof MintError) {
    return error.message;
  }

  if (error instanceof Error && error.cause !== undefined) {
    return `${error.message}\n\n${inspect(error.cause)}`;
  }

  return inspect(error);
};
