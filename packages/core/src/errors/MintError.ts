import type { MintErrorCode } from "src/types/MintErrorCode";

/**
 * A mistake of the programmer, and never a wrong ID. Its message says what to do.
 *
 * @example
 * ```ts
 * if (error instanceof MintError && error.code === "no random") {
 *   // This phone has no `crypto.getRandomValues`.
 * }
 * ```
 */
export class MintError extends Error {
  override name = "MintError";
  code: MintErrorCode;

  constructor(code: MintErrorCode, message: string) {
    super(`Mint: ${message}`);
    this.code = code;
  }
}
