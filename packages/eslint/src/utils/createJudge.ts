import ts from "typescript";
import type { Program, Type, TypeReference } from "typescript";
import { createHolds } from "src/utils/createHolds";
import { isBuiltIn } from "src/utils/isBuiltIn";
import { isId } from "src/utils/isId";
import { isReference } from "src/utils/isReference";
import { listOwnProperties } from "src/utils/listOwnProperties";

/** What nobody checked: an `any`, or a value that says itself that it is no ID. */
type Doubt = "any" | "plain";

/** What stands in one place of both types. The first one is `undefined` where nothing is. */
type Pair = [Type | undefined, Type];

const { Any, Never, Null, TypeParameter, Undefined, Unknown } = ts.TypeFlags;

const EMPTY = new Set([Never, Null, Undefined]);
const OPEN = new Set([TypeParameter, Unknown]);

// Some types have no end, and what is so far away is not worth the time.
const LIMIT = 1000;

/** Tells whether a value of one type becomes an ID that nobody checked, when it is taken for the other type. It compares them place by place, so a good ID says nothing about the one beside it. */
export const createJudge = (program: Program) => {
  const checker = program.getTypeChecker();
  const holds = createHolds(program);

  const listParts = (type: Type) => {
    if (type.isUnion()) {
      return type.types;
    }

    return [type];
  };

  // `state as Loaded` leaves the other states out, and they say nothing about it.
  const isClose = (one: Type, other: Type) =>
    checker.isTypeAssignableTo(one, other) ||
    checker.isTypeAssignableTo(other, one);

  const isList = (type: Type) =>
    checker.isArrayType(type) || checker.isTupleType(type);

  /** Whether each argument of one means the same as the one of the other. Of a type that somebody wrote, the properties say more. */
  const isAlike = (from: TypeReference, to: TypeReference) => {
    if (isList(from) && isList(to)) {
      return true;
    }

    if (!isBuiltIn(to.getSymbol(), program)) {
      return false;
    }

    // A promise is given where a function may return anything that is like one.
    return (
      from.target === to.target ||
      (checker.getTypeArguments(from).length === 1 &&
        checker.getTypeArguments(to).length === 1)
    );
  };

  const listArguments = (from: Type, to: Type): Pair[] => {
    if (!isReference(from) || !isReference(to) || !isAlike(from, to)) {
      return [];
    }

    const given = checker.getTypeArguments(from);
    const wanted = checker.getTypeArguments(to);

    const pair = (one: Type | undefined, other: Type | undefined): Pair[] => {
      if (one === undefined || other === undefined) {
        return [];
      }

      return [[one, other]];
    };

    // A list has one, and a tuple has one for each place.
    return [
      ...given.flatMap((one, index) =>
        pair(one, wanted[index] ?? wanted.at(-1)),
      ),
      ...wanted
        .slice(given.length)
        .flatMap((other) => pair(given.at(-1), other)),
    ];
  };

  const listProperties = (from: Type, to: Type) => {
    const properties = new Map(
      from.getProperties().map((property) => [property.escapedName, property]),
    );

    return listOwnProperties(to, program).flatMap((property): Pair[] => {
      const given = properties.get(property.escapedName);
      const wanted = checker.getTypeOfSymbol(property);

      if (given !== undefined) {
        return [[checker.getTypeOfSymbol(given), wanted]];
      }

      if ((property.flags & ts.SymbolFlags.Optional) !== 0) {
        return [];
      }

      return [[undefined, wanted]];
    });
  };

  const listNames = (from: Type, to: Type) =>
    checker.getIndexInfosOfType(to).flatMap((wanted): Pair[] => [
      ...checker.getIndexInfosOfType(from).flatMap((given): Pair[] => [
        [given.keyType, wanted.keyType],
        [given.type, wanted.type],
      ]),
      ...listOwnProperties(from, program).map((property): Pair => [
        checker.getTypeOfSymbol(property),
        wanted.type,
      ]),
    ]);

  const listPairs = (from: Type, to: Type) => {
    if (isList(to)) {
      return listArguments(from, to);
    }

    return [
      ...listArguments(from, to),
      ...listProperties(from, to),
      ...listNames(from, to),
    ];
  };

  const isDoubtful: {
    [One in Doubt]: (one: Type | undefined, other: Type) => boolean;
  } = {
    any: (one) => one?.flags === Any,
    plain: (one, other) =>
      one === undefined ||
      OPEN.has(one.flags) ||
      (one.flags !== Any && isId(other) && !holds(one)),
  };

  return (given: Type, wanted: Type, doubt: Doubt) => {
    const seen = new Map<Type, Set<Type>>();
    let pairs = 0;

    const isNew = (one: Type, other: Type) => {
      const others = seen.get(one) ?? new Set();
      const isFirst = !others.has(other);

      seen.set(one, others.add(other));
      pairs += 1;

      return isFirst && pairs < LIMIT;
    };

    const isUnchecked = ([one, other]: Pair): boolean => {
      if (one === other || !holds(other)) {
        return false;
      }

      if (one !== undefined && EMPTY.has(one.flags)) {
        return false;
      }

      if (isDoubtful[doubt](one, other)) {
        return true;
      }

      // An `any` has no places that could be compared.
      if (one === undefined || one.flags === Any || !isNew(one, other)) {
        return false;
      }

      if (one.isUnion() || other.isUnion()) {
        return listParts(one).some((part) => {
          const near = listParts(other).filter((to) => isClose(part, to));

          return near.length > 0 && near.every((to) => isUnchecked([part, to]));
        });
      }

      return listPairs(one, other).some(isUnchecked);
    };

    return isUnchecked([given, wanted]);
  };
};
