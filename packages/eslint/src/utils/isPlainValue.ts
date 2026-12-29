import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import type { TSESTree } from "@typescript-eslint/utils";

/** Whether a value gives a parameter without a type the one of any text or number, such as `""`. */
export const isPlainValue = (node: TSESTree.Expression) =>
  node.type === AST_NODE_TYPES.TemplateLiteral ||
  (node.type === AST_NODE_TYPES.Literal &&
    (typeof node.value === "string" || typeof node.value === "number"));
