import type { AnyKind } from "@priemskiyyy/mint";
import { schema } from "src/utils/schema";
import { toEffect } from "src/utils/internal/toEffect";

/** What every kind has in Effect. The name is for the error. */
export const createReader = (name: string, kind: AnyKind) => ({
  schema: schema(kind),
  parse: (value: unknown) => toEffect(name, kind.parse(value)),
});
