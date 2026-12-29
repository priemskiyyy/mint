import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import type { TSESTree } from "@typescript-eslint/utils";
import { createRule } from "src/utils/createRule";
import { isPlain } from "src/utils/isPlain";
import { isPlainValue } from "src/utils/isPlainValue";
import { readName } from "src/utils/readName";

/** `id`, `folderId`, `folder_id`, `folderID` and more than one of them, and not `paid` or `grid`. */
const NAME = /^ids?$|[a-z\d]I[dD]s?$|_ids?$/;

type Method = TSESTree.MethodDefinition | TSESTree.TSAbstractMethodDefinition;

type Property =
  | TSESTree.AccessorProperty
  | TSESTree.PropertyDefinition
  | TSESTree.TSAbstractAccessorProperty
  | TSESTree.TSAbstractPropertyDefinition
  | TSESTree.TSPropertySignature;

type Options = [{ ignore: string[] }?];

export const noPlainId = createRule<Options, "plain">({
  name: "no-plain-id",
  meta: {
    type: "problem",
    docs: {
      description:
        "Forbid an ID that is only a string in a parameter or a type.",
    },
    messages: {
      plain:
        '`{{name}}` takes every ID, also the one of something else. Say whose it is, such as Id<"folder">.',
    },
    schema: [
      {
        type: "object",
        properties: {
          ignore: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Names of IDs that are not yours.",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  create: (context) => {
    const [{ ignore } = { ignore: [] }] = context.options;
    const ignored = new Set(ignore);

    const report = (key: TSESTree.Node) => {
      const name = readName(key);

      if (name !== undefined && NAME.test(name) && !ignored.has(name)) {
        context.report({ node: key, messageId: "plain", data: { name } });
      }
    };

    const check = (key: TSESTree.Node, type: TSESTree.TypeNode | undefined) => {
      if (type !== undefined && isPlain(type)) {
        report(key);
      }
    };

    return {
      Identifier: (node) => {
        // What a variable holds is often not checked yet. What a function takes should be.
        if (node.parent.type === AST_NODE_TYPES.VariableDeclarator) {
          return;
        }

        check(node, node.typeAnnotation?.typeAnnotation);
      },
      // In `{ id = "" }` the type stands elsewhere, and `[id = ""]` is a part of a list.
      ":matches(ArrowFunctionExpression, FunctionDeclaration, FunctionExpression, TSParameterProperty) > AssignmentPattern":
        ({ left, right }: TSESTree.AssignmentPattern) => {
          if (
            left.type === AST_NODE_TYPES.Identifier &&
            left.typeAnnotation === undefined &&
            isPlainValue(right)
          ) {
            report(left);
          }
        },
      RestElement: ({ argument, typeAnnotation }) => {
        check(argument, typeAnnotation?.typeAnnotation);
      },
      TSNamedTupleMember: ({ label, elementType }) => {
        check(label, elementType);
      },
      "TSPropertySignature, PropertyDefinition, TSAbstractPropertyDefinition, AccessorProperty, TSAbstractAccessorProperty":
        (node: Property) => {
          if (!node.computed) {
            check(node.key, node.typeAnnotation?.typeAnnotation);
          }
        },
      ":matches(PropertyDefinition, AccessorProperty)[computed=false][readonly=false]":
        ({
          key,
          typeAnnotation,
          value,
        }: TSESTree.AccessorProperty | TSESTree.PropertyDefinition) => {
          if (
            typeAnnotation === undefined &&
            value !== null &&
            isPlainValue(value)
          ) {
            report(key);
          }
        },
      "TSMethodSignature[kind='get'][computed=false]": ({
        key,
        returnType,
      }: TSESTree.TSMethodSignature) => {
        check(key, returnType?.typeAnnotation);
      },
      ":matches(MethodDefinition, TSAbstractMethodDefinition)[kind='get'][computed=false]":
        ({ key, value }: Method) => {
          check(key, value.returnType?.typeAnnotation);
        },
    };
  },
});
