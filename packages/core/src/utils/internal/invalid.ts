import type { Because } from "src/types/Because";
import type { Invalid } from "src/types/Invalid";

/** The answer to what is no ID. */
export const invalid = (because: Because): Invalid => ({
  status: "invalid",
  because,
});
