import type { Shape } from "src/types/internal/Shape";
import type { Spelling } from "src/types/internal/Spelling";

/** Every way to write the IDs of a kind that we make, the new one first. Empty for a kind that has only one, or none of ours. */
export const listSpellings = (shape: Shape): Spelling[] => {
  if (!("was" in shape)) {
    return [];
  }

  const { form, prefix, was } = shape;

  return [{ form, prefix }, ...was];
};
