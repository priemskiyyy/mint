import type { IdColumn } from "src/types/IdColumn";

export type Held = Pick<IdColumn, "as" | "kind">;
