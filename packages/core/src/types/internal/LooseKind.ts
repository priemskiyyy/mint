import type { AnyKind } from "src/types/AnyKind";
import type { Parsed } from "src/types/Parsed";

/** Any kind at runtime. What a kind cannot do is not there. */
export type LooseKind = AnyKind & {
  name: string;
  prefix: string;
  keys: (object: object) => (number | string)[];
  create?: () => string;
  uuid?: (id: string) => string;
  from?: (uuid: string) => Parsed<string>;
  at?: (id: string) => Date;
  since?: (moment: Date) => string;
};
