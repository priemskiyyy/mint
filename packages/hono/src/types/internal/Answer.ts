import type { TypedResponse } from "hono";

/** What a route can answer with, with the type of its body or without. */
export type Answer = Response | TypedResponse;
