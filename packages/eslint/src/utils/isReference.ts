import ts from "typescript";

/** Whether a type has types of its own, as a list and a promise have. */
export const isReference = (type: ts.Type): type is ts.TypeReference =>
  "objectFlags" in type &&
  typeof type.objectFlags === "number" &&
  (type.objectFlags & ts.ObjectFlags.Reference) !== 0;
