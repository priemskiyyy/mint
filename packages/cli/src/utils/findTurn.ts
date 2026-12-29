import { mint } from "@priemskiyyy/mint";
import type { KnownKind } from "src/types/KnownKind";
import type { OwnLook } from "src/types/OwnLook";
import type { Turn } from "src/types/Turn";
import { CommandError } from "src/utils/CommandError";
import { declareKind } from "src/utils/declareKind";
import { isOwn } from "src/utils/isOwn";

const find = (kinds: KnownKind[], prefix: string) => {
  for (const { kind, declared } of kinds) {
    if (isOwn(declared) && declared.prefix === prefix) {
      return { kind, look: declared, was: declared.was };
    }
  }

  return undefined;
};

/** `usr` was in hex when nothing else can be meant. */
const guessOld = ({ form, prefix }: OwnLook, from: string): OwnLook => {
  if (prefix === from && form === "typeid") {
    return { form: "hex", prefix: from };
  }

  return { form: "typeid", prefix: from };
};

/** What `mint rename` was asked for, as your kinds know it. It says the same before you change the prefix in the code, and behind that. */
export const findTurn = (
  kinds: KnownKind[],
  { from, to }: { from: string; to: string },
): Turn => {
  // It says what is wrong with a prefix better than anybody here.
  mint({ kinds: { from } });
  mint({ kinds: { to } });

  const old = find(kinds, from);
  const next = find(kinds, to);

  if (next !== undefined) {
    const { kind, look, was } = next;
    const looks = was.filter(({ prefix }) => prefix === from);

    if (old !== undefined && old.kind !== kind) {
      throw new CommandError(
        `"${from}" is ${old.kind.name} and "${to}" is ${kind.name}, so nobody could tell them apart behind that.`,
      );
    }

    if (looks.length === 0) {
      const line = declareKind(kinds, {
        name: kind.name,
        look,
        was: [...was, guessOld(look, from)],
      });

      throw new CommandError(
        `Your kinds do not say that ${kind.name} was ever written with "${from}". If it was: ${line}`,
      );
    }

    return {
      kind,
      from: looks,
      to: { form: look.form, prefix: to },
      todo: undefined,
    };
  }

  if (old !== undefined) {
    const { kind, look, was } = old;
    const behind = { form: look.form, prefix: to };

    // On the way back, the new one is an old one still.
    const over = [...was, { form: look.form, prefix: from }].filter(
      ({ form, prefix }) => form !== behind.form || prefix !== to,
    );

    return {
      kind,
      from: over.filter(({ prefix }) => prefix === from),
      to: behind,
      todo: declareKind(kinds, { name: kind.name, look: behind, was: over }),
    };
  }

  if (kinds.length > 0) {
    throw new CommandError(
      `None of your kinds is written with "${from}" or "${to}" today.`,
    );
  }

  if (from === to) {
    throw new CommandError(
      "The prefix stays, so only the form can change, and nobody saw your kinds to say from which one. Write --ids and the file that exports your mint.",
    );
  }

  return {
    kind: undefined,
    from: [{ form: "typeid", prefix: from }],
    to: { form: "typeid", prefix: to },
    todo: undefined,
  };
};
