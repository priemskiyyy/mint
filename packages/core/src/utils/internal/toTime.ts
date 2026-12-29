/** A time as the first 12 digits of an ID. */
export const toTime = (time: number) => time.toString(16).padStart(12, "0");
