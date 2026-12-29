import ts from "typescript";
import type { Program, Type } from "typescript";
import { isId } from "src/utils/isId";
import { isReference } from "src/utils/isReference";
import { listOwnProperties } from "src/utils/listOwnProperties";

// A type can be endless, such as a tree of lists. An ID behind so many others is not worth the time.
const LIMIT = 1000;

/** Tells whether an ID of Mint is somewhere in a type: the type itself, in a list, or in a property. It remembers every answer. */
export const createHolds = (program: Program) => {
  const checker = program.getTypeChecker();
  const answers = new Map<Type, boolean>();

  // Nobody can parse a connection of Drizzle, though it knows every table and what is in there.
  const isTool = (type: Type) =>
    type
      .getSymbol()
      ?.declarations?.some(
        (declaration) =>
          ts.isClassDeclaration(declaration) &&
          program.isSourceFileFromExternalLibrary(declaration.getSourceFile()),
      ) ?? false;

  const listInside = (type: Type) => {
    if (isTool(type)) {
      return [];
    }

    if (type.isUnionOrIntersection()) {
      return type.types;
    }

    return [
      ...(isReference(type) ? checker.getTypeArguments(type) : []),
      ...listOwnProperties(type, program).map((property) =>
        checker.getTypeOfSymbol(property),
      ),
      ...checker
        .getIndexInfosOfType(type)
        .flatMap((info) => [info.keyType, info.type]),
    ];
  };

  const search = (type: Type) => {
    const types = new Set([type]);

    // A set hands out what it gets on the way, too.
    for (const one of types) {
      if (isId(one)) {
        return true;
      }

      if (types.size < LIMIT) {
        listInside(one).forEach((inside) => types.add(inside));
      }
    }

    return false;
  };

  return (type: Type) => {
    const answer = answers.get(type) ?? search(type);

    answers.set(type, answer);

    return answer;
  };
};
