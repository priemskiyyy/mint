/** A UUID without its dashes. */
export const toDigits = (uuid: string) => uuid.replaceAll("-", "");
