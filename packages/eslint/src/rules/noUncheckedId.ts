import { ESLintUtils } from "@typescript-eslint/utils";
import type { TSESTree } from "@typescript-eslint/utils";
import ts from "typescript";
import { createGiven } from "src/utils/createGiven";
import { createJudge } from "src/utils/createJudge";
import { createRule } from "src/utils/createRule";

type Assertion = TSESTree.TSAsExpression | TSESTree.TSTypeAssertion;
type Callback = TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression;

export const noUncheckedId = createRule({
  name: "no-unchecked-id",
  meta: {
    type: "problem",
    docs: {
      description:
        "Forbid an ID that nobody checked, such as one out of `JSON.parse`.",
    },
    messages: {
      unchecked:
        "This becomes an ID, and nobody checked it. Ask your mint first, such as ids.folder.parse(value).",
    },
    schema: [],
  },
  create: (context) => {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();
    const isUnchecked = createJudge(services.program);
    const readGiven = createGiven(services);

    const checkAny = (node: TSESTree.Expression) => {
      const place = services.esTreeNodeToTSNodeMap.get(node);

      // The first word of `new.target` is none.
      if (!ts.isExpression(place)) {
        return;
      }

      const wanted = checker.getContextualType(place);

      if (
        wanted !== undefined &&
        isUnchecked(services.getTypeAtLocation(node), wanted, "any")
      ) {
        context.report({ node, messageId: "unchecked" });
      }
    };

    const checkAssertion = (node: Assertion) => {
      const from = services.getTypeAtLocation(node.expression);

      const to = services.getTypeAtLocation(node);

      // What the compiler takes without the `as` is no promise, and what comes out of an `any` is reported there.
      if (
        !checker.isTypeAssignableTo(from, to) &&
        isUnchecked(from, to, "plain")
      ) {
        context.report({ node, messageId: "unchecked" });
      }

      checkAny(node);
    };

    // `(folder: Folder) => …` says what the function gets, and an `any` lets it say everything.
    const checkCallback = (node: Callback) => {
      node.params.forEach((parameter, index) => {
        const given = readGiven(node, index);

        if (
          given !== undefined &&
          isUnchecked(given, services.getTypeAtLocation(parameter), "any")
        ) {
          context.report({ node: parameter, messageId: "unchecked" });
        }
      });
    };

    return {
      ":matches(Identifier, MemberExpression, CallExpression, AwaitExpression, TaggedTemplateExpression):not(Property > .key, AwaitExpression > .argument)":
        checkAny,
      "TSAsExpression, TSTypeAssertion": checkAssertion,
      "ArrowFunctionExpression, FunctionExpression": checkCallback,
    };
  },
});
