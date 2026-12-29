import { quoteName } from "src/sql/quoteName";
import { quoteTable } from "src/sql/quoteTable";
import { quoteText } from "src/sql/quoteText";
import { writeCheck } from "src/sql/writeCheck";
import { writeTail } from "src/sql/writeTail";
import type { Finder } from "src/types/Finder";
import type { Move } from "src/types/Move";
import type { OwnLook } from "src/types/OwnLook";

/** One statement for each column and each look that is over. Twice does nothing more than once. */
export const writeUpdates = ({ from, to, places }: Move, finder: Finder) => {
  const writeNew = (name: string, look: OwnLook) => {
    const start = look.prefix.length + 2;

    const tail =
      look.form === to.form
        ? `substr(${name}, ${start})`
        : writeTail({ from: look.form, to: to.form, finder }, { name, start });

    return `${quoteText(`${to.prefix}_`)} || ${tail}`;
  };

  return places.flatMap((place) => {
    const name = quoteName(place.column);
    const update = `UPDATE ${quoteTable(place)}`;

    return from.map((look) => {
      if (!place.isList) {
        return [
          update,
          `  SET ${name} = ${writeNew(name, look)}`,
          `  WHERE ${writeCheck(name, look)};`,
        ].join("\n");
      }

      const isOld = writeCheck("one", look);

      return [
        update,
        `  SET ${name} = ARRAY(`,
        `    SELECT CASE WHEN ${isOld} THEN ${writeNew("one", look)} ELSE one END`,
        `    FROM unnest(${name}) WITH ORDINALITY AS list(one, spot)`,
        "    ORDER BY spot",
        "  )",
        `  WHERE array_ndims(${name}) = 1`,
        `    AND EXISTS (SELECT 1 FROM unnest(${name}) AS list(one) WHERE ${isOld});`,
      ].join("\n");
    });
  });
};
