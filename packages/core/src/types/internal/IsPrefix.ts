type Letter =
  | "a"
  | "b"
  | "c"
  | "d"
  | "e"
  | "f"
  | "g"
  | "h"
  | "i"
  | "j"
  | "k"
  | "l"
  | "m"
  | "n"
  | "o"
  | "p"
  | "q"
  | "r"
  | "s"
  | "t"
  | "u"
  | "v"
  | "w"
  | "x"
  | "y"
  | "z";

type HasOnly<Text extends string, Sign extends string> = Text extends ""
  ? true
  : Text extends `${infer First}${infer Rest}`
    ? First extends Sign
      ? HasOnly<Rest, Sign>
      : false
    : false;

/** Whether an ID of ours can begin with it. How long it may be is only known at runtime. */
export type IsPrefix<Text extends string> = Text extends
  "" | `_${string}` | `${string}_`
  ? false
  : HasOnly<Text, Letter | "_">;
