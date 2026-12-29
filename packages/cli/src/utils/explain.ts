import type { Explained } from "src/types/Explained";
import type { KnownKind } from "src/types/KnownKind";
import { explainNumber } from "src/utils/explainNumber";
import { explainPrefixed } from "src/utils/explainPrefixed";
import { explainUuid } from "src/utils/explainUuid";
import { listBeginnings } from "src/utils/listBeginnings";

/** Everything that can be said about a text that may be an ID. Without kinds, only what every such ID says itself. */
export const explain = (text: string, kinds: KnownKind[]): Explained => {
  if (/\s/.test(text)) {
    return {
      status: "invalid",
      problem: "There is a blank or a new line in it. No ID has one.",
    };
  }

  // Somebody else may begin their IDs with a digit, and `which` asks for the prefix first, too.
  if (
    listBeginnings(kinds).some(({ beginning }) => text.startsWith(beginning))
  ) {
    return explainPrefixed(text, kinds);
  }

  if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text)) {
    return explainUuid(text, kinds);
  }

  if (/^\d+$/.test(text)) {
    return explainNumber(text, kinds);
  }

  return explainPrefixed(text, kinds);
};
