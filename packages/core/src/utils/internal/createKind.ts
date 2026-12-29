import type { LooseKind } from "src/types/internal/LooseKind";
import type { Shape } from "src/types/internal/Shape";
import { createForeignKind } from "src/utils/internal/createForeignKind";
import { createNumberKind } from "src/utils/internal/createNumberKind";
import { createOwnKind } from "src/utils/internal/createOwnKind";
import { createUuidKind } from "src/utils/internal/createUuidKind";

/** The kind of a form. */
export const createKind = (shape: Shape, next: () => string): LooseKind => {
  if (shape.form === "foreign") {
    return createForeignKind(shape.name, shape.prefix);
  }

  if (shape.form === "number") {
    return createNumberKind(shape.name);
  }

  if (shape.form === "uuid") {
    return createUuidKind(shape.name, next);
  }

  // It takes only what is left, so a new form is refused here by the compiler.
  return createOwnKind(shape, next);
};
