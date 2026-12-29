import { mint } from "@priemskiyyy/mint";
import * as Crypto from "expo-crypto";

/** A phone has no random of its own that Mint could find. This is the one line that an app on a phone has to add. */
export const ids = mint({
  kinds: { folder: "fol", user: "usr" },
  random: Crypto.getRandomValues,
});
