import type { Explained } from "src/types/Explained";
import type { KnownKind } from "src/types/KnownKind";
import { explainPrefixed } from "src/utils/explainPrefixed";
import { listBeginnings } from "src/utils/listBeginnings";

/** Behind the prefix comes the time, and that begins with a 0 until the year 2527. So `usr_name` is no broken ID, and `usr_01h2xcej` is one that was cut off. 32 hex signs are an ID, too, and without a time in it they begin with anything. */
const MEANT = /^(?:0[0-9a-z]{7,}|[0-9a-f]{32})$/i;

/** Finds the IDs with a prefix in any text, and what was meant to be one. */
export const createFinder = (kinds: KnownKind[]) => {
  // `foreign()` takes any sign in its prefix, also those that mean something here.
  const beginnings = listBeginnings(kinds).map(({ beginning }) =>
    beginning.replaceAll(/\W/g, String.raw`\$&`),
  );

  const pattern = new RegExp(
    `(?<![0-9a-z_])(?:${beginnings.join("|")})([0-9a-z]+)`,
    "gi",
  );

  return (line: string) => {
    if (beginnings.length === 0) {
      return [];
    }

    return Array.from(line.matchAll(pattern)).flatMap(
      ([text, tail = ""]): { text: string; explained: Explained }[] => {
        const explained = explainPrefixed(text, kinds);

        if (explained.status === "invalid" && !MEANT.test(tail)) {
          return [];
        }

        return [{ text, explained }];
      },
    );
  };
};
