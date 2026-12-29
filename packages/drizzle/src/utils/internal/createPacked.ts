import { customType } from "drizzle-orm/pg-core";
import type { LooseKind } from "src/types/internal/LooseKind";

/** A column that keeps the UUID of an ID, and gives the ID. */
export const createPacked = (
  { name: kind, uuid, from }: LooseKind,
  name: string,
) => {
  if (uuid === undefined || from === undefined) {
    throw new TypeError(
      "Mint: only an ID that we make has a UUID. Leave `as` out, and the column is a text.",
    );
  }

  return customType<{ data: string; driverData: string }>({
    dataType: () => "uuid",
    toDriver: uuid,
    fromDriver: (value) => {
      const parsed = from(value);

      if (parsed.status === "invalid") {
        throw new Error(
          `Mint: a row holds a UUID that is no ID of ${kind}, because its version is not 7. Did \`gen_random_uuid()\` make it?`,
        );
      }

      return parsed.id;
    },
  })(name);
};
