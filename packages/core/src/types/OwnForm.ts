import type { Form } from "src/types/Form";

/** The two forms that Mint makes behind a prefix. Only they can be turned into each other. */
export type OwnForm = Extract<Form, "hex" | "typeid">;
