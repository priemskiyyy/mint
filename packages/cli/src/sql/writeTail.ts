import type { OwnForm } from "@priemskiyyy/mint/tools";
import { FORMS } from "src/sql/FORMS";
import type { Finder } from "src/types/Finder";

/** 26 signs have room for 130 bits, so the first two are empty. */
const BITS = 128;

/**
 * The same UUID behind the prefix, written in the other form, as an expression of SQL. Every new sign has its bits in one or two of the old ones.
 *
 * It is long, but it is one statement, so the foreign keys can hold.
 */
export const writeTail = (
  { from, to, finder }: { from: OwnForm; to: OwnForm; finder: Finder },
  { name, start }: { name: string; start: number },
) => {
  const old = FORMS[from];
  const next = FORMS[to];
  const gap = old.length * old.bits - BITS;
  const missing = next.length * next.bits - BITS;

  const read = (sign: number) =>
    `(${finder}('${old.signs}', substr(${name}, ${start + sign}, 1)) - 1)`;

  return Array.from({ length: next.length }, (_, index) => {
    const first = Math.max(0, index * next.bits - missing) + gap;
    const last = (index + 1) * next.bits - missing + gap - 1;
    const left = Math.floor(first / old.bits);
    const right = Math.floor(last / old.bits);
    const behind = (right + 1) * old.bits - 1 - last;
    const both = `(${read(left)} * ${2 ** old.bits} + ${read(right)})`;
    const value = left === right ? read(left) : both;

    return `substr('${next.signs}', ${value} / ${2 ** behind} % ${2 ** (last - first + 1)} + 1, 1)`;
  }).join(" ||\n    ");
};
