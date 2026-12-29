import fc from "fast-check";
import { toDigits } from "src/utils/internal/toDigits";

const createHex = (length: number) =>
  fc
    .array(fc.constantFrom(..."0123456789abcdef"), {
      minLength: length,
      maxLength: length,
    })
    .map((signs) => signs.join(""));

/** The 32 digits of a UUID, at any time and with any random part. */
export const digits = {
  /** The version that we make. */
  seven: fc
    .tuple(
      createHex(12),
      createHex(3),
      fc.constantFrom(..."89ab"),
      createHex(15),
    )
    .map(([time, count, variant, rest]) => `${time}7${count}${variant}${rest}`),
  /** Those that others make. */
  other: fc
    .uuid({ version: [1, 2, 3, 4, 5, 6, 8] })
    .map((uuid) => toDigits(uuid)),
  /** Also those that no UUID has. */
  any: createHex(32),
};
