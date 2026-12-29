import type { AnyKind, IdOf } from "@priemskiyyy/mint";
import type { InputOf } from "@priemskiyyy/mint/tools";
import type { ZodType } from "zod";

/** An ID as a schema of Zod. It takes every old spelling and gives the new one. */
export type ZodId<One extends AnyKind> = ZodType<IdOf<One>, InputOf<One>>;
