import type { LooseKind } from "src/types/internal/LooseKind";
import type { Made } from "src/types/internal/Made";
import { listSpellings } from "src/utils/internal/listSpellings";

/** Finds the kind of a text by its beginning, so a hundred kinds take no longer than two. */
export const createWhich = (made: Made[]) => {
  const own = new Map<string, LooseKind>();
  const foreign: LooseKind[] = [];

  for (const { shape, kind } of made) {
    for (const { prefix } of listSpellings(shape)) {
      own.set(prefix, kind);
    }

    if (shape.form === "foreign") {
      foreign.push(kind);
    }
  }

  return (value: unknown) => {
    if (typeof value !== "string") {
      return { status: "invalid" };
    }

    const kind =
      own.get(value.slice(0, value.lastIndexOf("_"))) ??
      foreign.find(({ prefix }) => value.startsWith(prefix));

    if (kind === undefined) {
      return { status: "invalid" };
    }

    const parsed = kind.parse(value);

    if (parsed.status === "invalid") {
      return { status: "invalid" };
    }

    return { status: "ok", kind: kind.name, id: parsed.id };
  };
};
