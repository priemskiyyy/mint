import type { AnyKind } from "@priemskiyyy/mint";
import { Schema } from "effect";

/** The check of an ID that is read, in the words and with the JSON Schema of its kind. */
export const createRead = ({ validate, jsonSchema }: AnyKind["~standard"]) =>
  Schema.makeFilter(
    (value: number | string) => validate(value).issues?.[0]?.message,
    {
      toJsonSchema: () => {
        const input = jsonSchema.input({ target: "draft-2020-12" });

        if (input.type !== "string") {
          return input;
        }

        // `Schema.String` has said the type already.
        const { type: _type, ...rest } = input;

        return rest;
      },
    },
  );
