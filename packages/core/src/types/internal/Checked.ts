import type { Declarations } from "src/types/Declarations";
import type { Declared } from "src/types/Declared";
import type { Hint } from "src/types/Hint";
import type { BadPrefix } from "src/types/internal/BadPrefix";
import type { Clash } from "src/types/internal/Clash";
import type { ForeignNames } from "src/types/internal/ForeignNames";
import type { OwnNames } from "src/types/internal/OwnNames";

type Reserved = "either" | "which";

type Refuse<Name, One extends Declared, Others> = Name extends Reserved
  ? Hint<`"${Name}" is a function of Mint. Call the kind something else`>
  : [BadPrefix<One>] extends [never]
    ? [Others] extends [never]
      ? unknown
      : Hint<`Nobody could tell it apart from ${Others & string}. Give one of them another prefix`>
    : Hint<`"${BadPrefix<One>}" is no prefix. Write letters from a to z, with "_" only between them`>;

type RefuseAll<
  Kinds extends Declarations,
  Own,
  OwnKeys extends keyof Own,
  Foreign,
  ForeignKeys extends keyof Foreign,
> = {
  [Name in keyof Kinds]: Refuse<
    Name,
    Kinds[Name],
    Clash<Name, Kinds[Name], Own, OwnKeys, Foreign, ForeignKeys>
  >;
};

/** Refuses what `mint()` would throw at, as far as the compiler can see it. A kind that is right stays as it is. */
export type Checked<Kinds extends Declarations> = RefuseAll<
  Kinds,
  OwnNames<Kinds>,
  keyof OwnNames<Kinds>,
  ForeignNames<Kinds>,
  keyof ForeignNames<Kinds>
>;
