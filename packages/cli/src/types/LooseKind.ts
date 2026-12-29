import type { Parsed } from "@priemskiyyy/mint";

/** Any kind at runtime. What a kind cannot do is not there. */
export type LooseKind = {
  name: string;
  parse: (value: unknown) => Parsed<number | string>;
  create?: () => string;
  at?: (id: string) => Date;
  uuid?: (id: string) => string;
  from?: (uuid: string) => Parsed<string>;
};
