import type { AnyIds } from "@priemskiyyy/mint";
import { inspect } from "@priemskiyyy/mint/tools";
import type { KnownKind } from "src/types/KnownKind";
import type { LooseKind } from "src/types/LooseKind";
import { isObject } from "src/utils/isObject";

const isKind = (value: unknown): value is LooseKind =>
  isObject(value) && "parse" in value;

/** Every kind of a mint, in the order in which they were declared. */
export const listKinds = (ids: AnyIds) => {
  const all = inspect(ids);

  return Object.entries(ids).flatMap(([name, kind]): KnownKind[] => {
    const declared = all.find((one) => one.name === name);

    // `which` and `either` are no kinds.
    if (declared === undefined || !isKind(kind)) {
      return [];
    }

    return [{ kind, declared }];
  });
};
