import { MintError } from "src/errors/MintError";
import type { Parsed } from "src/types/Parsed";
import { PATTERNS } from "src/utils/constants/PATTERNS";
import { invalid } from "src/utils/internal/invalid";
import { toDigits } from "src/utils/internal/toDigits";
import { toUuid } from "src/utils/internal/toUuid";
import { toWhole } from "src/utils/internal/toWhole";

type MakerOptions = {
  name: string;
  /** Gives the digits of a new UUID. */
  next: () => string;
  parse: (value: unknown) => Parsed<string>;
  /** Turns 32 digits into an ID, and `read` turns it back. */
  write: (digits: string) => string;
  read: (id: string) => string;
};

const UUID = new RegExp(toWhole(PATTERNS.uuid));

/** What every kind can do whose IDs we make. */
export const createMaker = ({
  name,
  next,
  parse,
  write,
  read,
}: MakerOptions) => {
  const getDigits = (id: string) => {
    const parsed = parse(id);

    // The types refuse it, but a cast or a row without a check gets here. A wrong date would be believed.
    if (parsed.status === "invalid") {
      throw new MintError(
        "no id",
        `this is no ID of ${name}, it is ${parsed.because}. Something got here past \`parse\`. Call ids.${name}.parse(value) where the value comes in.`,
      );
    }

    return read(parsed.id);
  };

  return {
    getDigits,
    create: () => write(next()),
    uuid: (id: string) => toUuid(getDigits(id)),
    from: (uuid: unknown) => {
      if (typeof uuid !== "string") {
        return invalid("not a string");
      }

      if (!UUID.test(uuid)) {
        return invalid("broken");
      }

      return parse(write(toDigits(uuid)));
    },
  };
};
