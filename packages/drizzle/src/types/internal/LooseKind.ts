import type { AnyKind, Parsed } from "@priemskiyyy/mint";

/** Any kind at runtime. What a kind cannot do is not there. */
export type LooseKind = AnyKind & {
  name?: string;
  prefix?: string;
  create?: () => string;
  uuid?: (id: string) => string;
  from?: (uuid: string) => Parsed<string>;
};
