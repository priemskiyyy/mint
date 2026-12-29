import type { Parsed } from "src/types/Parsed";

/** The answer to an ID. */
export const ok = <One>(id: One): Parsed<One> => ({ status: "ok", id });
