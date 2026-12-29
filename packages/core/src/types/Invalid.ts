import type { Because } from "src/types/Because";

/** The answer to what is no ID. It says why. */
export type Invalid = { status: "invalid"; because: Because };
