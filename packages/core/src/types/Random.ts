/**
 * Fills the bytes that it gets, as `crypto.getRandomValues` does. What it returns is not read.
 *
 * It has to be good enough for a secret. `Math.random` is not.
 */
export type Random = (bytes: Uint8Array<ArrayBuffer>) => unknown;
