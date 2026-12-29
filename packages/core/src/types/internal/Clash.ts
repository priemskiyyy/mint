import type { Declared } from "src/types/Declared";
import type { BeginningOf } from "src/types/internal/BeginningOf";
import type { ForeignBeginningOf } from "src/types/internal/ForeignBeginningOf";

// Ours are cut at the last underscore, so "team" beside "team_member" is fine. Those of others are not cut, so one of them may not begin like another ID.
type Overlapping<Text extends string, Names, Keys extends keyof Names> = {
  [Other in Keys & string]: Text extends `${Other}${string}`
    ? Names[Other]
    : Other extends `${Text}${string}`
      ? Names[Other]
      : never;
}[Keys & string];

type Same<
  Text extends string,
  Names,
  Keys extends keyof Names,
> = Text extends Keys ? Names[Text] : never;

/**
 * The names of the other kinds that nobody could tell apart from this one.
 *
 * `Own` and `Foreign` hold all beginnings. They and their keys are made once for all kinds, or the compiler would make them again for each, and a few hundred kinds would take it seconds.
 */
export type Clash<
  Name,
  One extends Declared,
  Own,
  OwnKeys extends keyof Own,
  Foreign,
  ForeignKeys extends keyof Foreign,
> = Extract<
  Exclude<
    | Overlapping<BeginningOf<One>, Foreign, ForeignKeys>
    | Overlapping<ForeignBeginningOf<One>, Foreign, ForeignKeys>
    | Overlapping<ForeignBeginningOf<One>, Own, OwnKeys>
    | Same<BeginningOf<One>, Own, OwnKeys>,
    Name
  >,
  string
>;
