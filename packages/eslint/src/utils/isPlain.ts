import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import type { TSESTree } from "@typescript-eslint/utils";

const LISTS = new Set(["Array", "ReadonlyArray", "ReadonlySet", "Set"]);

/** Whether a type takes any text or number, by itself, in a list or beside something else. */
export const isPlain = (type: TSESTree.TypeNode): boolean => {
  if (
    type.type === AST_NODE_TYPES.TSStringKeyword ||
    type.type === AST_NODE_TYPES.TSNumberKeyword
  ) {
    return true;
  }

  if (type.type === AST_NODE_TYPES.TSUnionType) {
    return type.types.some(isPlain);
  }

  if (type.type === AST_NODE_TYPES.TSArrayType) {
    return isPlain(type.elementType);
  }

  if (type.type === AST_NODE_TYPES.TSTypeOperator) {
    return type.typeAnnotation !== undefined && isPlain(type.typeAnnotation);
  }

  return (
    type.type === AST_NODE_TYPES.TSTypeReference &&
    type.typeName.type === AST_NODE_TYPES.Identifier &&
    LISTS.has(type.typeName.name) &&
    (type.typeArguments?.params.some(isPlain) ?? false)
  );
};
