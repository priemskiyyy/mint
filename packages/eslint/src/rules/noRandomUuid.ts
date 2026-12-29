import { ASTUtils, AST_NODE_TYPES } from "@typescript-eslint/utils";
import type { TSESTree } from "@typescript-eslint/utils";
import { createRule } from "src/utils/createRule";

const NAME = "randomUUID";

export const noRandomUuid = createRule({
  name: "no-random-uuid",
  meta: {
    type: "problem",
    docs: {
      description:
        "Forbid `crypto.randomUUID()`, which makes an ID of nothing.",
    },
    messages: {
      random:
        "Nobody can see what this is an ID of, and a database cannot sort it by time. Make it with your mint, such as ids.folder.create().",
    },
    schema: [],
  },
  create: (context) => {
    const report = (node: TSESTree.Node) => {
      context.report({ node, messageId: "random" });
    };

    return {
      MemberExpression: (node) => {
        if (ASTUtils.getPropertyName(node) === NAME) {
          report(node.property);
        }
      },
      ImportSpecifier: ({ imported }) => {
        if (
          imported.type === AST_NODE_TYPES.Identifier &&
          imported.name === NAME
        ) {
          report(imported);
        }
      },
      "ObjectPattern > Property": (node: TSESTree.Property) => {
        if (ASTUtils.getPropertyName(node) === NAME) {
          report(node.key);
        }
      },
    };
  },
});
