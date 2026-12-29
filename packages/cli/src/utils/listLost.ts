import type { Look } from "src/types/Look";
import type { Looks } from "src/types/Looks";
import { describeLook } from "src/utils/describeLook";
import { isOwn } from "src/utils/isOwn";
import { LOCK } from "src/utils/LOCK";

const isIn = (looks: Look[] | undefined, { form, prefix }: Look) =>
  looks?.some((one) => one.form === form && one.prefix === prefix) ?? false;

/** Every look that was there before and that is lost or taken now, one sentence each. */
export const listLost = (before: Looks, now: Looks) =>
  Object.entries(before).flatMap(([name, looks]) => {
    const findHeir = (look: Look) =>
      Object.keys(now).find(
        (other) => isIn(now[other], look) && !isIn(before[other], look),
      );

    const heirs = new Set(looks.map(findHeir));

    return looks.flatMap((look) => {
      if (isIn(now[name], look)) {
        return [];
      }

      const heir = findHeir(look);
      const said = `${name} was written as ${describeLook(look)}`;
      const over = `When no such ID is left anywhere, take it out of ${LOCK}.`;

      if (heir === undefined) {
        return [
          `${said}, and nothing reads that now. Rows with it still exist, ${isOwn(look) ? "so name it in `was`." : "and `was` cannot name it. So leave the kind as it is, and give the new form to another one."} ${over}`,
        ];
      }

      // The same look under another name is a rename. But then the old name is gone.
      if (now[name] !== undefined) {
        return [
          `${said}, and now that is ${heir}, while there still is a ${name}. Its old rows would be read as ${heir}. ${over}`,
        ];
      }

      const other = Array.from(heirs).find(
        (one) => one !== undefined && one !== heir,
      );

      if (other !== undefined) {
        return [
          `${said}, and now that is ${heir}, while others of them are ${other}. One kind cannot become two, because nobody knows which row is what. ${over}`,
        ];
      }

      return [];
    });
  });
