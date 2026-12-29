import type { JsonSchema } from "src/types/JsonSchema";

/** A new JSON Schema for each question, so nobody changes the one of somebody else. */
export type SchemaPair = { input: () => JsonSchema; output: () => JsonSchema };
