const SIGN = "[0-9a-hjkmnp-tv-z]";

/**
 * How the IDs of each form look behind their prefix. The code and the JSON Schema both read this, so they cannot disagree.
 *
 * Only UUIDs of version 7 are taken where the time is read. In base32 the version is `[ef]`, and the variant `[89abr-tv]`. The first sign has three bits, so a greater one would be too large.
 */
export const PATTERNS = {
  typeid: `[0-7]${SIGN}{9}[ef]${SIGN}{2}[89abr-tv]${SIGN}{12}`,
  hex: "[0-9a-f]{12}7[0-9a-f]{3}[89ab][0-9a-f]{15}",
  uuid: "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
  foreign: "[!-~]{1,255}",
};
