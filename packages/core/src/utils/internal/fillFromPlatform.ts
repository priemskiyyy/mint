import { MintError } from "src/errors/MintError";
import type { Random } from "src/types/Random";

const hasRandom = (value: unknown): value is { getRandomValues: Random } =>
  typeof value === "object" &&
  value !== null &&
  "getRandomValues" in value &&
  typeof value.getRandomValues === "function";

/** The random numbers of the platform. Where it has none, that is said and nothing worse is taken. */
export const fillFromPlatform: Random = (bytes) => {
  const crypto: unknown = Reflect.get(globalThis, "crypto");

  if (!hasRandom(crypto)) {
    throw new MintError(
      "no random",
      "this platform has no `crypto.getRandomValues`. In React Native, install expo-crypto and write `mint({ kinds, random: Crypto.getRandomValues })`.",
    );
  }

  return crypto.getRandomValues(bytes);
};
