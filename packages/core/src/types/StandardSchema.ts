import type { JsonSchema } from "src/types/JsonSchema";

type JsonSchemaOptions = {
  /** `"draft-2020-12"`, `"draft-07"` or `"openapi-3.0"`. The standard asks for a throw at every other one. */
  target: string;
};

/**
 * What every kind has behind `~standard`: Standard Schema and Standard JSON Schema, version 1.
 *
 * It is written out here, because Mint depends on nothing. https://standardschema.dev
 */
export type StandardSchema<Output, Input> = {
  version: 1;
  vendor: "mint";
  types?: { input: Input; output: Output };
  validate: (
    value: unknown,
  ) =>
    { value: Output; issues?: undefined } | { issues: { message: string }[] };
  jsonSchema: {
    /** What `parse` takes, with every old spelling. */
    input: (options: JsonSchemaOptions) => JsonSchema;
    /** What `parse` gives, and that is only the new one. */
    output: (options: JsonSchemaOptions) => JsonSchema;
  };
};
