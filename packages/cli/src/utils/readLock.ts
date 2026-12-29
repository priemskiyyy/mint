import type { Form } from "@priemskiyyy/mint/tools";
import type { Look } from "src/types/Look";
import type { Looks } from "src/types/Looks";
import { CommandError } from "src/utils/CommandError";
import { isObject } from "src/utils/isObject";
import { LOCK } from "src/utils/LOCK";

const FORMS: { [One in Form]: true } = {
  foreign: true,
  hex: true,
  number: true,
  typeid: true,
  uuid: true,
};

const isLook = (value: unknown): value is Look =>
  isObject(value) &&
  "form" in value &&
  typeof value.form === "string" &&
  Object.hasOwn(FORMS, value.form) &&
  "prefix" in value &&
  typeof value.prefix === "string";

const isLooks = (value: unknown): value is Looks =>
  isObject(value) &&
  Object.values(value).every(
    (looks: unknown) =>
      Array.isArray(looks) && looks.length > 0 && looks.every(isLook),
  );

const parseLooks = (lock: unknown) => {
  if (!isObject(lock) || !("kinds" in lock) || !isLooks(lock.kinds)) {
    throw new TypeError("It has no list of kinds.");
  }

  return lock.kinds;
};

/** What the lock file says, or an error when somebody broke it, such as git with a conflict. */
export const readLock = (text: string) => {
  try {
    return parseLooks(JSON.parse(text));
  } catch (error) {
    throw new CommandError(
      `${LOCK} cannot be read. Take it back from git, where it was right.`,
      { cause: error },
    );
  }
};
