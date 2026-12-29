import type { Declared } from "src/types/Declared";
import type { Kind } from "src/types/Kind";
import type { OwnKind } from "src/types/OwnKind";
import type { Renamed } from "src/types/Renamed";
import type { Spec } from "src/types/Spec";
import type { TimedKind } from "src/types/TimedKind";

/** What a kind can do, by what was declared. A function that it cannot have is not there. */
export type KindOf<Name extends string, One extends Declared> = One extends
  Renamed | Spec<"hex" | "typeid"> | string
  ? TimedKind<Name>
  : One extends Spec<"uuid">
    ? OwnKind<Name>
    : One extends Spec<"foreign">
      ? Kind<Name>
      : One extends Spec<"number">
        ? Kind<Name, number>
        : never;
