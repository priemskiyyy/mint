import { createWrong } from "src/testing/internal/createWrong";
import type { Target } from "src/types/internal/Target";
import type { Wrong } from "src/types/Wrong";

/** Every wrong value for a kind. */
export const collectWrong = (
  { kind, others }: Target,
  onlyText: boolean,
): Wrong[] =>
  createWrong(kind, kind.create(), others).flatMap(([what, value]) => {
    if (onlyText && typeof value !== "string") {
      return [];
    }

    return [{ what, value }];
  });
