import { noPlainId } from "src/rules/noPlainId";
import { noRandomUuid } from "src/rules/noRandomUuid";
import { noUncheckedId } from "src/rules/noUncheckedId";
import type { Plugin } from "src/types/Plugin";

/** The rules by themselves, for your own choice of them. */
export const plugin: Plugin = {
  meta: {
    name: "@priemskiyyy/mint-eslint",
    version: "0.1.0",
    namespace: "mint",
  },
  rules: {
    "no-plain-id": noPlainId,
    "no-random-uuid": noRandomUuid,
    "no-unchecked-id": noUncheckedId,
  },
};
