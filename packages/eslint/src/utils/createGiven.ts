import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import type {
  ParserServicesWithTypeInformation,
  TSESTree,
} from "@typescript-eslint/utils";
import ts from "typescript";
import type { Symbol } from "typescript";

type Callback = TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression;

const isRest = ({ valueDeclaration }: Symbol) =>
  valueDeclaration !== undefined &&
  ts.isParameter(valueDeclaration) &&
  valueDeclaration.dotDotDotToken !== undefined;

/** Tells what a function that is handed over gets in one place, when the other side says it. */
export const createGiven = (services: ParserServicesWithTypeInformation) => {
  const checker = services.program.getTypeChecker();

  return (node: Callback, index: number) => {
    const { parent } = node;
    const place = services.esTreeNodeToTSNodeMap.get(node);

    if (parent.type === AST_NODE_TYPES.CallExpression) {
      const callee = services.getTypeAtLocation(parent.callee);

      // Such as `JSON.parse(text).map(…)`.
      if (callee.flags === ts.TypeFlags.Any) {
        return callee;
      }
    }

    // A method of a class is handed to nobody.
    if (!ts.isExpression(place)) {
      return undefined;
    }

    const context = checker.getContextualType(place);

    if (context === undefined) {
      return undefined;
    }

    const parameter = checker
      .getNonNullableType(context)
      .getCallSignatures()
      .at(0)?.parameters[index];

    // `(...all: any[]) => void` only says that it takes every function.
    if (parameter === undefined || isRest(parameter)) {
      return undefined;
    }

    return checker.getTypeOfSymbolAtLocation(parameter, place);
  };
};
