// One bug each, planted by `mutate.mjs`. `before` has to be in the file exactly once.

const core = "packages/core/src";
const inside = `${core}/utils/internal`;
const testing = `${core}/testing`;
const hono = "packages/hono/src/utils";
const effect = "packages/effect/src/utils";
const zod = "packages/zod/src/utils";
const drizzle = "packages/drizzle/src";
const cli = "packages/cli/src";
const lint = "packages/eslint/src";

export const mutants = [
  // Law 1 and 4: what `create` makes, `parse` takes, and a UUID is the same ID.
  {
    name: "the variant is wrong",
    file: `${inside}/createSource.ts`,
    before: "(8 + (Number",
    after: "(4 + (Number",
  },
  {
    name: "base32 loses its first bits",
    file: `${inside}/createSource.ts`,
    before: 'padStart(2, "0")',
    after: 'padStart(1, "0")',
  },
  {
    name: "any uuid becomes an id",
    file: `${core}/utils/constants/PATTERNS.ts`,
    before: 'hex: "[0-9a-f]{12}7',
    after: 'hex: "[0-9a-f]{12}[1-8]',
  },
  {
    name: "a uuid in capitals is taken",
    file: `${inside}/createMaker.ts`,
    before: "new RegExp(toWhole(PATTERNS.uuid))",
    after: 'new RegExp(toWhole(PATTERNS.uuid), "i")',
  },

  // Law 2: an ID of one kind never passes for another.
  {
    name: "the kind is not compared",
    file: `${inside}/createOwnKind.ts`,
    before: "spellings.filter((one) => one.prefix === beginning)",
    after: "spellings.filter((one) => one.prefix !== null)",
  },
  {
    name: "cut at the first underscore",
    file: `${inside}/createOwnKind.ts`,
    before: 'id.lastIndexOf("_")',
    after: 'id.indexOf("_")',
  },
  {
    name: "`which` cuts at the first underscore",
    file: `${inside}/createWhich.ts`,
    before: 'value.lastIndexOf("_")',
    after: 'value.indexOf("_")',
  },
  {
    name: "a foreign prefix may overlap",
    file: `${inside}/checkShapes.ts`,
    before: "one.beginning.startsWith(other.beginning) ||",
    after: "",
  },
  {
    name: "a foreign prefix may overlap the other way round",
    file: `${inside}/checkShapes.ts`,
    before: "other.beginning.startsWith(one.beginning)",
    after: "false",
  },
  {
    name: "two forms may share a prefix",
    file: `${inside}/checkShapes.ts`,
    before: "return one.name !== other.name || one.form === other.form;",
    after: "return one.form === other.form;",
  },
  {
    name: "a swapped id is called broken",
    file: `${inside}/createOwnKind.ts`,
    before: 'return invalid("another kind");',
    after: 'return invalid("broken");',
  },
  {
    name: "`either` takes every kind",
    file: `${inside}/createEither.ts`,
    before: "!names.includes(kind.name)",
    after: 'kind.name === ""',
  },
  {
    name: "`either` hides that an id is broken",
    file: `${inside}/createEither.ts`,
    before: 'if (parsed.because !== "another kind") {',
    after: 'if (parsed.because === "not a string") {',
  },

  // Law 3: the IDs of one process only grow.
  {
    name: "the clock may go back",
    file: `${inside}/createSource.ts`,
    before: "if (clock > time) {",
    after: "if (clock !== time) {",
  },
  {
    name: "no counter in a millisecond",
    file: `${inside}/createSource.ts`,
    before: "count += 1;",
    after: "count += 0;",
  },
  {
    name: "the counter runs over",
    file: `${inside}/createSource.ts`,
    before: "if (count === COUNTS) {",
    after: "if (count === 5000) {",
  },
  {
    name: "the counter begins in the upper half",
    file: `${inside}/createSource.ts`,
    before: "% (COUNTS / 2)",
    after: "% COUNTS",
  },
  {
    name: "the time runs over",
    file: `${inside}/createSource.ts`,
    before: "if (time > LAST_TIME) {",
    after: "if (time > LAST_TIME + 1) {",
  },
  {
    name: "every kind counts for itself",
    file: `${core}/utils/mint.ts`,
    before: "kind: createKind(shape, next),",
    after: "kind: createKind(shape, createSource({ now, random })),",
  },

  // Law 5: one ID has one spelling.
  {
    name: "too large an id is taken",
    file: `${core}/utils/constants/PATTERNS.ts`,
    before: "typeid: `[0-7]",
    after: "typeid: `[0-9a-z]",
  },
  {
    name: "the version is not checked",
    file: `${core}/utils/constants/PATTERNS.ts`,
    before: "{9}[ef]${SIGN}",
    after: "{10}${SIGN}",
  },
  {
    name: "the variant is not checked",
    file: `${core}/utils/constants/PATTERNS.ts`,
    before: "{2}[89abr-tv]",
    after: "{2}${SIGN}",
  },
  {
    name: "a look-alike letter is taken",
    file: `${core}/utils/constants/PATTERNS.ts`,
    before: 'SIGN = "[0-9a-hjkmnp-tv-z]"',
    after: 'SIGN = "[0-9a-hjkmnop-tv-z]"',
  },
  {
    name: "a piece of a text is enough",
    file: `${inside}/toWhole.ts`,
    before: "$`",
    after: "`",
  },
  {
    name: "a number with a zero before it",
    file: `${inside}/createNumberKind.ts`,
    before: "/^(?:0|[1-9][0-9]*)$/",
    after: "/^[0-9]+$/",
  },
  {
    name: "a number that is not exact",
    file: `${inside}/createNumberKind.ts`,
    before: "Number.isSafeInteger(value)",
    after: "Number.isInteger(value)",
  },
  {
    name: "minus zero is a number",
    file: `${inside}/createNumberKind.ts`,
    before: " && !Object.is(value, -0)",
    after: "",
  },
  {
    name: "`is` changes a text into a number",
    file: `${inside}/createReader.ts`,
    before: " && parsed.id === value",
    after: "",
  },
  {
    name: "keys that are not in the object",
    file: `${inside}/createReader.ts`,
    before: 'parsed.status === "invalid" || `${parsed.id}` !== key',
    after: 'parsed.status === "invalid"',
  },

  // Law 6: the JSON Schema says the same as the code.
  {
    name: "the pattern forgets the old ids",
    file: `${inside}/createOwnKind.ts`,
    before: "input: () => createPattern(spellings)",
    after: "input: () => createPattern([{ form, prefix }])",
  },
  {
    name: "the pattern of the output still has the old ids",
    file: `${inside}/createOwnKind.ts`,
    before: "output: () => createPattern([{ form, prefix }])",
    after: "output: () => createPattern(spellings)",
  },
  {
    name: "a sign of a foreign prefix stands for any sign",
    file: `${inside}/createForeignKind.ts`,
    before: "`${escape(prefix)}${PATTERNS.foreign}`",
    after: "`${prefix}${PATTERNS.foreign}`",
  },
  {
    name: "a dash is escaped, which strict validators refuse",
    file: `${inside}/createForeignKind.ts`,
    before: "{}|/]/g",
    after: "{}|/-]/g",
  },
  {
    name: "the schema of a number forgets the text",
    file: `${inside}/createNumberKind.ts`,
    before:
      'anyOf: [createOutput(), { type: "string", pattern: createTextPattern() }],',
    after: "anyOf: [createOutput()],",
  },
  {
    name: "any JSON Schema target",
    file: `${inside}/createStandard.ts`,
    before: "if (!TARGETS.includes(target)) {",
    after: 'if (target === "") {',
  },

  // Law 8: an old spelling is the same ID in the new one.
  {
    name: "an old id keeps its old spelling",
    file: `${inside}/createOwnKind.ts`,
    before: "return ok(write(FORMS[found.form].read(rest)));",
    after: "return ok(value);",
  },
  {
    name: "an old form is not turned",
    file: `${inside}/createOwnKind.ts`,
    before: "return ok(write(FORMS[found.form].read(rest)));",
    after: "return ok(`${prefix}_${rest}`);",
  },
  {
    name: "an old prefix is given to another kind",
    file: `${inside}/checkShapes.ts`,
    before: "listSpellings(shape).map((",
    after: "listSpellings(shape).slice(0, 1).map((",
  },
  {
    name: "`which` forgets the old ids",
    file: `${inside}/createWhich.ts`,
    before: "of listSpellings(shape)) {",
    after: "of listSpellings(shape).slice(0, 1)) {",
  },

  // What the programmer hears.
  {
    name: "an error does not say who speaks",
    file: `${core}/errors/MintError.ts`,
    before: "super(`Mint: ${message}`);",
    after: "super(message);",
  },
  {
    name: "an empty random is taken",
    file: `${inside}/createSource.ts`,
    before: "drawn === before || /^0+$/.test(drawn)",
    after: "drawn === before",
  },
  {
    name: "a random that stands still is taken",
    file: `${inside}/createSource.ts`,
    before: "drawn === before || /^0+$/.test(drawn)",
    after: "/^0+$/.test(drawn)",
  },
  {
    name: "a broken clock is taken",
    file: `${inside}/createSource.ts`,
    before: "!Number.isFinite(moment) || moment < 0 || moment > LAST_TIME",
    after: "false",
  },
  {
    name: "a clock that says `null` makes IDs of 1970",
    file: `${inside}/createSource.ts`,
    before: "!Number.isFinite(moment)",
    after: "Number.isNaN(moment)",
  },
  {
    name: "a quiet way back to Math.random",
    file: `${inside}/fillFromPlatform.ts`,
    before: "if (!hasRandom(crypto)) {",
    after:
      "if (!hasRandom(crypto)) {\n    bytes.fill(1 + Math.random() * 254);\n\n    return bytes;\n  }\n\n  if (!hasRandom(crypto)) {",
  },
  {
    name: "a wrong id gives a wrong date",
    file: `${inside}/createMaker.ts`,
    before: 'if (parsed.status === "invalid") {',
    after:
      'if (parsed.status === "invalid") {\n      return read(`${id}`);\n    }\n\n    if (parsed.status === "invalid") {',
  },
  {
    name: "`since` is not the lowest",
    file: `${inside}/createOwnKind.ts`,
    before: "}70008${",
    after: "}7fff8${",
  },
  {
    name: "`since` takes any date",
    file: `${inside}/createOwnKind.ts`,
    before: "if (!(time >= 0 && time <= LAST_TIME)) {",
    after: "if (time === -1) {",
  },

  // The helpers for tests, which nobody else tests.
  {
    name: "`attack` forgets the good id",
    file: `${testing}/attack.ts`,
    before: "if (!(await takes(target.kind.create()))) {",
    after: "if (await takes(null)) {",
  },
  {
    name: "`attack` does not wait",
    file: `${testing}/attack.ts`,
    before: "if (await takes(value)) {",
    after: "if (takes(value) === true) {",
  },
  {
    name: "`attack` forgets the other kinds",
    file: `${testing}/internal/readTarget.ts`,
    before: "others: listOthers(readMint(test).kinds, kind)",
    after: "others: []",
  },
  {
    name: "an address gets more than text",
    file: `${testing}/internal/collectWrong.ts`,
    before: 'onlyText && typeof value !== "string"',
    after: "onlyText && value === null",
  },
  {
    name: "`fuzz` only looks for what is taken",
    file: `${testing}/fuzz.ts`,
    before: "if ((await takes(value)) === isGood) {",
    after: "if (!(await takes(value)) || isGood) {",
  },
  {
    name: "`fuzz` names the longest",
    file: `${testing}/fuzz.ts`,
    before: "value.length < known.length",
    after: "value.length > known.length",
  },
  {
    name: "the ids of a test change with every run",
    file: `${testing}/internal/createRandom.ts`,
    before: "Math.abs(Math.trunc(seed))",
    after: "Math.abs(Math.trunc(seed + Date.now()))",
  },
  {
    name: "`stress` does not see bits that stand still",
    file: `${testing}/internal/createBitCounter.ts`,
    before: "3.5 * Math.sqrt(all)",
    after: "3.5 * all",
  },
  {
    name: "`stress` does not see an id that is smaller",
    file: `${testing}/stress.ts`,
    before: "if (uuid <= before) {",
    after: 'if (uuid === "") {',
  },
  {
    name: "a second copy of Mint is not found",
    file: `${core}/utils/constants/OPTIONS.ts`,
    before: "Symbol.for(",
    after: "Symbol(",
  },

  // What the compiler refuses.
  {
    name: "a plain text passes for an id",
    file: `${core}/types/Id.ts`,
    before: "{ [kind]: Name };",
    after: "{ [kind]?: Name };",
    isAboutTypes: true,
  },
  {
    name: "the compiler lets two kinds share a prefix",
    file: `${core}/types/internal/Clash.ts`,
    before: "| Same<BeginningOf<One>, Own, OwnKeys>,",
    after: ",",
    isAboutTypes: true,
  },
  {
    name: "the compiler lets a foreign prefix overlap",
    file: `${core}/types/internal/Clash.ts`,
    before: "| Overlapping<ForeignBeginningOf<One>, Own, OwnKeys>",
    after: "",
    isAboutTypes: true,
  },
  {
    name: "`which` promises a kind that it cannot find",
    file: `${core}/types/Found.ts`,
    before: 'Spec<"number" | "uuid">',
    after: 'Spec<"number">',
    isAboutTypes: true,
  },
  {
    name: "a bare uuid has a time",
    file: `${core}/types/KindOf.ts`,
    before: "? OwnKind<Name>",
    after: "? TimedKind<Name>",
    isAboutTypes: true,
  },
  {
    name: "`attack` takes a kind that nobody here can make",
    file: `${core}/types/OwnName.ts`,
    before: "    : never;",
    after: "    : Name;",
    isAboutTypes: true,
  },

  // The tools: the same kinds, seen from outside or with another clock.
  {
    name: "`inspect` forgets the old spellings",
    file: `${core}/tools/inspect.ts`,
    before: "...readShape(name, declared),",
    after: "...readShape(name, declared), was: [],",
  },
  {
    name: "`remint` keeps the old clock",
    file: `${core}/tools/remint.ts`,
    before: "options.now ?? now",
    after: "now ?? options.now",
  },
  {
    name: "`remint` keeps the old random",
    file: `${core}/tools/remint.ts`,
    before: "options.random ?? random",
    after: "random ?? options.random",
  },

  // Law 7: every border gives the verdict of the kind.
  {
    name: "Hono takes the first of two",
    file: `${hono}/internal/readValue.ts`,
    before: "values.length > 1",
    after: "values.length > 2",
  },
  {
    name: "Hono forgets the ID that was checked before",
    file: `${hono}/internal/createCheck.ts`,
    before: "...context.req.valid(target),",
    after: "",
  },
  {
    name: "Hono hands on the old spelling",
    file: `${hono}/internal/createCheck.ts`,
    before: "found.set(name, parsed.id)",
    after: "found.set(name, value)",
  },
  {
    name: "an optional ID may be wrong",
    file: `${hono}/internal/createCheck.ts`,
    before: "value === undefined && isOptional",
    after: "isOptional",
  },
  {
    name: "every ID of a request may be missing",
    file: `${hono}/internal/createCheck.ts`,
    before: "value === undefined && isOptional",
    after: "value === undefined",
  },
  {
    name: "a wrong ID in the address says why",
    file: `${hono}/hono.ts`,
    before: "refuse: (context) => notFound(context)",
    after: "refuse: badRequest",
  },
  {
    name: "nobody hears of a name that the route lacks",
    file: `${hono}/internal/createCheck.ts`,
    before: 'value === undefined && target === "param"',
    after: 'value === null && target === "param"',
  },
  {
    name: "Effect does not say which kind was asked for",
    file: `${effect}/internal/toEffect.ts`,
    before: "new InvalidId({ kind, because: parsed.because })",
    after: 'new InvalidId({ kind: "id", because: parsed.because })',
  },
  {
    name: "the schema of Effect hands on the old spelling",
    file: `${effect}/internal/createDecode.ts`,
    before: "toValue(read.value)",
    after: "toValue(value)",
  },
  {
    name: "Effect reads the number of an address its own way",
    file: `${effect}/internal/createCount.ts`,
    before: "toCodecStringTree: () =>",
    after: "toCodecIso: () =>",
  },
  {
    name: "Effect takes a wrong ID when its checks are off",
    file: `${effect}/internal/createDecode.ts`,
    before:
      "return Effect.fail(new SchemaIssue.InvalidValue({ message }, value));",
    after: "return Effect.succeed(toValue(value));",
  },
  {
    name: "Effect writes the ID of another kind",
    file: `${effect}/internal/createToday.ts`,
    before: "if (is(value)) {",
    after: 'if (is(value) || typeof value === "string") {',
  },
  {
    name: "an `HttpApi` says that the server was wrong",
    file: "packages/effect/src/errors/InvalidId.ts",
    before: "httpApiStatus: 400",
    after: "httpApiStatus: 500",
  },
  {
    name: "the layer of a mint with more kinds fits",
    file: "packages/effect/src/types/NeedsIds.ts",
    before: "(all: All) => All",
    after: "All",
    isAboutTypes: true,
  },
  {
    name: "two mints share one service",
    file: `${effect}/internal/createIds.ts`,
    before: "`@priemskiyyy/mint-effect/Ids(${spelled})`",
    after: "`@priemskiyyy/mint-effect/Ids`",
  },
  {
    name: "Effect counts apart from the app",
    file: `${effect}/internal/createIds.ts`,
    before: "clock !== LIVE",
    after: "clock !== null",
  },
  {
    name: "a property test of Effect draws only the first kind",
    file: `${effect}/internal/createText.ts`,
    before: "Schema.Union([text, ...others])",
    after: "text",
  },
  {
    name: "a test of Effect sees the real time",
    file: `${effect}/internal/createIds.ts`,
    before: "clock === LIVE",
    after: "clock === null",
  },
  {
    name: "a test of Effect ignores its own clock",
    file: `${effect}/internal/createIds.ts`,
    before: "clock === LIVE",
    after: "clock !== null",
  },
  {
    name: "every test of Effect has the same IDs",
    file: `${effect}/internal/createIds.ts`,
    before: "createTestMint(ids, { ...options, now: clock })",
    after: "createTestMint(ids, { now: clock })",
  },
  {
    name: "a kind hides the service `Ids`",
    file: `${effect}/effect.ts`,
    before: '"Ids" in ids',
    after: '"ids" in ids',
  },
  {
    name: "Zod hands on the old spelling",
    file: `${zod}/zod.ts`,
    before: "return `${read.value}`;",
    after: "return value;",
  },
  {
    name: "Zod writes a number that the kind refuses",
    file: `${zod}/zod.ts`,
    before: ".refine(kind.is, { error })",
    after: ".refine(() => true, { error })",
  },
  {
    name: "the output of Zod has the old spelling, too",
    file: `${zod}/zod.ts`,
    before: "z.string().regex(toExpression(output), { error })",
    after: "z.string().regex(input, { error })",
  },
  {
    name: "Zod has words of its own",
    file: `${zod}/zod.ts`,
    before: ".string({ error })",
    after: ".string()",
  },
  {
    name: "an `either` has only the pattern of its first kind",
    file: "packages/core/src/tools/listPatterns.ts",
    before: "return anyOf.flatMap(readPatterns);",
    after: "return anyOf.slice(0, 1).flatMap(readPatterns);",
  },

  // The databases: what goes in comes out, in the order in which it was made.
  {
    name: "a packed column gives the UUID",
    file: `${drizzle}/utils/internal/createPacked.ts`,
    before: "return parsed.id;",
    after: "return value;",
  },
  {
    name: "a packed column takes any UUID",
    file: `${drizzle}/utils/internal/createPacked.ts`,
    before: 'parsed.status === "invalid"',
    after: 'parsed.status === "invalid" && value === ""',
  },
  {
    name: "Postgres keeps a bare UUID as text",
    file: `${drizzle}/utils/internal/createPgText.ts`,
    before: 'readSort(kind) === "uuid"',
    after: 'readSort(kind) === "text"',
  },
  {
    name: "a number has no place for the large ones",
    file: `${drizzle}/postgres/column.ts`,
    before: 'bigint(options.name ?? "", { mode: "number" })',
    after: 'integer(options.name ?? "")',
    imports: 'import { integer } from "drizzle-orm/pg-core";\n',
  },
  {
    name: "a key of Postgres makes no ID",
    file: `${drizzle}/postgres/key.ts`,
    before: "return column.$defaultFn(create);",
    after: "return column;",
  },
  {
    name: "a key of SQLite makes no ID",
    file: `${drizzle}/sqlite/key.ts`,
    before: "return column.$defaultFn(create);",
    after: "return column;",
  },
  {
    name: "SQLite gives the number of a deleted row again",
    file: `${drizzle}/sqlite/key.ts`,
    before: "{ autoIncrement: true }",
    after: "{ autoIncrement: false }",
  },
  {
    name: "a column of many takes the IDs of every kind",
    file: `${drizzle}/types/internal/Holding.ts`,
    before: "$type: Value[]",
    after: "$type: string[]",
    isAboutTypes: true,
  },
  {
    name: "a column takes the IDs of every kind",
    file: `${drizzle}/types/internal/Holding.ts`,
    before: "$type: Value }",
    after: "$type: string }",
    isAboutTypes: true,
  },

  // A column that `mint rename` can find.
  {
    name: "a column of Drizzle forgets its kind",
    file: `${drizzle}/utils/internal/hold.ts`,
    before: "Reflect.set(config, HELD, held);",
    after: "Reflect.set(config, HELD, undefined);",
  },
  {
    name: "a table that is exported twice is listed twice",
    file: `${drizzle}/tools/listColumns.ts`,
    before: "new Set<unknown>(Object.values(schema))",
    after: "Object.values(schema)",
  },

  // `mint rename`: the SQL does what `parse` does, and no link is lost.
  {
    name: "the SQL reads one bit too many",
    file: `${cli}/sql/writeTail.ts`,
    before: "2 ** (last - first + 1)",
    after: "2 ** (last - first + 2)",
  },
  {
    name: "the SQL moves what is too long",
    file: `${cli}/sql/writeCheck.ts`,
    before: "`length(${name}) = ${prefix.length + 1 + length}`",
    after: "`length(${name}) >= ${prefix.length + 1 + length}`",
  },
  {
    name: "the SQL moves an ID of a UUID of any version",
    file: `${cli}/sql/writeCheck.ts`,
    before: `[10, "ef"]`,
    after: `[10, "0123456789abcdefghjkmnpqrstvwxyz"]`,
  },
  {
    name: "the SQL moves a hex ID with any variant",
    file: `${cli}/sql/writeCheck.ts`,
    before: `[16, "89ab"]`,
    after: `[16, "0123456789abcdef"]`,
  },
  {
    name: "a name with a quote ends the SQL",
    file: `${cli}/sql/quoteName.ts`,
    before: `name.replaceAll('"', '""')`,
    after: "name",
  },
  {
    name: "Postgres forgets a column that points there",
    file: `${cli}/sql/writePostgres.ts`,
    before: "IF link.child IS NULL OR ",
    after: "IF ",
  },
  {
    name: "Postgres cuts links in the wrong order",
    file: `${cli}/sql/writePostgres.ts`,
    before: "link.action NOT IN ('a', 'c')",
    after: "link.action NOT IN ('a', 'c', 'n')",
  },
  {
    name: "Postgres compares the foreign keys after every line",
    file: `${cli}/sql/writePostgres.ts`,
    before: "DEFERRABLE INITIALLY DEFERRED', link.one",
    after: "DEFERRABLE', link.one",
  },
  {
    name: "Postgres does not get its foreign keys back",
    file: `${cli}/sql/writePostgres.ts`,
    before: `    EXECUTE step;
`,
    after: `    NULL;
`,
  },
  {
    name: "SQLite forgets a column that points there",
    file: `${cli}/sql/writeSqlite.ts`,
    before: "AND (child.spot IS NULL OR ",
    after: "AND (",
  },
  {
    name: "SQLite cuts links in the wrong order",
    file: `${cli}/sql/writeSqlite.ts`,
    before: "NOT IN ('NO ACTION', 'CASCADE')",
    after: "NOT IN ('NO ACTION', 'CASCADE', 'SET NULL')",
  },
  {
    name: "SQLite compares the foreign keys after every line",
    file: `${cli}/sql/writeSqlite.ts`,
    before: "\\nPRAGMA defer_foreign_keys = ON;",
    after: "",
  },
  {
    name: "a list of IDs loses its order",
    file: `${cli}/sql/writeUpdates.ts`,
    before: "ORDER BY spot",
    after: "ORDER BY one",
  },
  {
    name: "a list of lists becomes one list",
    file: `${cli}/sql/writeUpdates.ts`,
    before: "WHERE array_ndims(${name}) = 1",
    after: "WHERE true",
  },
  {
    name: "`mint rename` forgets a list of Drizzle",
    file: `${drizzle}/utils/internal/readHeld.ts`,
    before: "return readHeld(inside, depth + 1);",
    after: "return undefined;",
  },
  {
    name: "D1 gets a transaction that it refuses",
    file: `${cli}/commands/renamePrefix.ts`,
    before: "  d1: writeSqlite,",
    after: `  d1: (move) => ["BEGIN;", writeSqlite(move), "COMMIT;"].join("\\n\\n"),`,
  },
  {
    name: "a key moves before the columns that point to it",
    file: `${cli}/utils/listPlaces.ts`,
    before: "Number(one.isKey) - Number(other.isKey)",
    after: "Number(other.isKey) - Number(one.isKey)",
  },
  {
    name: "`mint rename` moves the columns of every kind",
    file: `${cli}/utils/listPlaces.ts`,
    before: ".filter(({ kind }) => kind.is(id))",
    after: ".filter(() => id !== undefined)",
  },
  {
    name: "`mint rename` mixes two kinds",
    file: `${cli}/utils/findTurn.ts`,
    before: "old.kind !== kind",
    after: "old.kind === kind",
  },

  // `mint check`: no prefix gets lost.
  {
    name: "a prefix that is gone is fine",
    file: `${cli}/utils/listLost.ts`,
    before: "if (heir === undefined) {",
    after: `if (heir === undefined && look.prefix === "") {`,
  },
  {
    name: "two kinds may take each other's prefix",
    file: `${cli}/utils/listLost.ts`,
    before: "if (now[name] !== undefined) {",
    after: "if (now[name] === undefined) {",
  },
  {
    name: "a kind that looks like another one may go",
    file: `${cli}/utils/listLost.ts`,
    before: " && !isIn(before[other], look)",
    after: "",
  },
  {
    name: "another form with the same prefix is fine",
    file: `${cli}/utils/listLost.ts`,
    before: "one.form === form && ",
    after: "",
  },
  {
    name: "a CI writes the lock itself",
    file: `${cli}/commands/checkLooks.ts`,
    before: "options.frozen || io.isCi",
    after: "options.frozen",
  },
  {
    name: "a broken lock is an empty one",
    file: `${cli}/utils/readLock.ts`,
    before: "looks.every(isLook)",
    after: "looks.length < 9",
  },

  // The rest of the command.
  {
    name: "two processes may make the same ID",
    file: `${cli}/utils/compareStreams.ts`,
    before: "first.id === last?.id",
    after: "first.id === last?.id && first.reader === last.reader",
  },
  {
    name: "processes that never met prove something",
    file: `${cli}/commands/stressProcesses.ts`,
    before: "processes > 1 && shared === 0",
    after: "processes > 1 && shared < 0",
  },
  {
    name: "a process that failed is a good one",
    file: `${cli}/utils/createIo.ts`,
    before: "(await ended) !== 0",
    after: "(await ended) === null",
  },
  {
    name: "an old spelling is explained as a new one",
    file: `${cli}/utils/explainPrefixed.ts`,
    before: "isOld: id !== text",
    after: "isOld: id === text",
  },
  {
    name: "a log has only good IDs",
    file: `${cli}/commands/scanText.ts`,
    before: "broken += 1;",
    after: `broken += 0;
          continue;`,
  },
  {
    name: "an attack without an answer is a good one",
    file: `${cli}/commands/attackYours.ts`,
    before: "!isProblems(answer)",
    after: "answer === undefined",
  },
  {
    name: "problems end with 0",
    file: `${cli}/utils/runCli.ts`,
    before: "Math.min(report.problems?.length ?? 0, 1)",
    after: "0",
  },

  {
    name: "a cut ID in hex is measured like a TypeID",
    file: `${cli}/utils/describeFlaw.ts`,
    before: '  if (!forms.includes("hex")) {',
    after: "  if (forms.length > 0) {",
  },
  {
    name: "the ID of somebody else is measured like ours",
    file: `${cli}/utils/describeFlaw.ts`,
    before: '  if (forms.includes("foreign")) {',
    after: "  if (forms.length === 0) {",
  },
  {
    name: "digits are always a number, also where a prefix is one",
    file: `${cli}/utils/explain.ts`,
    before: "text.startsWith(beginning)",
    after: 'beginning === ""',
  },
  {
    name: "what was typed says whether a column is a list, and not the tables",
    file: `${cli}/utils/listOnce.ts`,
    before: ", place);",
    after: ", all.get(`${quoteTable(place)}.${place.column}`) ?? place);",
  },
  {
    name: "one process that repeats an ID is taken for two",
    file: `${cli}/utils/compareStreams.ts`,
    before: "first.id === last?.id && first.reader !== last.reader",
    after: "first.id === last?.id",
  },
  {
    name: "a log hides the hex IDs that no kind can read",
    file: `${cli}/utils/createFinder.ts`,
    before: "|[0-9a-f]{32})$/i",
    after: ")$/i",
  },

  {
    name: "rows move onto a prefix that another kind has",
    file: `${cli}/utils/declareKind.ts`,
    before: "others.map(",
    after: "others.slice(others.length).map(",
  },
  {
    name: "the way back names the new prefix as an old one, too",
    file: `${cli}/utils/findTurn.ts`,
    before: "form !== behind.form || prefix !== to",
    after: 'prefix !== ""',
  },
  {
    name: "rows in the other form stay behind before the code changes",
    file: `${cli}/utils/findTurn.ts`,
    before: "from: over.filter(({ prefix }) => prefix === from),",
    after: "from: [{ form: look.form, prefix: from }],",
  },
  {
    name: "nobody says that it saw no kinds",
    file: `${cli}/commands/renamePrefix.ts`,
    before: "turn.kind === undefined",
    after: "turn.kind === null",
  },
  {
    name: "rows that a policy hides are left behind in silence",
    file: `${cli}/sql/writePostgres.ts`,
    before: "  SET LOCAL row_security = off;\n",
    after: "",
  },
  {
    name: "the rest of the transaction sees no policies",
    file: `${cli}/sql/writePostgres.ts`,
    before: "  PERFORM set_config('row_security', hidden, true);\n",
    after: "",
  },
  {
    name: "somebody writes an old ID while the rows move",
    file: `${cli}/sql/writePostgres.ts`,
    before: '  LOCK TABLE ${tables.join(", ")};\n',
    after: "",
  },
  {
    name: "one kind becomes two, and that is fine",
    file: `${cli}/utils/listLost.ts`,
    before: "if (other !== undefined) {",
    after: "if (other === heir) {",
  },
  {
    name: "without a lock it says that it compared",
    file: `${cli}/commands/checkLooks.ts`,
    before: "if (text !== undefined) {",
    after: "if (text !== null) {",
  },

  // The rules for ESLint.
  {
    name: "an ID beside `null` is not seen as a string",
    file: `${lint}/utils/isPlain.ts`,
    before: "return type.types.some(isPlain);",
    after: "return type.types.every(isPlain);",
  },
  {
    name: "a list of plain IDs is not found",
    file: `${lint}/utils/isPlain.ts`,
    before: "return isPlain(type.elementType);",
    after: "return false;",
  },
  {
    name: "a word that ends with the same letters is an ID",
    file: `${lint}/rules/noPlainId.ts`,
    before: "/^ids?$|[a-z\\d]I[dD]s?$|_ids?$/",
    after: "/ids?$/i",
  },
  {
    name: "a name that is not yours is reported",
    file: `${lint}/rules/noPlainId.ts`,
    before: " && !ignored.has(name)",
    after: "",
  },
  {
    name: "a variable has to be checked before it is read",
    file: `${lint}/rules/noPlainId.ts`,
    before: "if (node.parent.type === AST_NODE_TYPES.VariableDeclarator) {",
    after: "if (ignored.has(node.name)) {",
  },
  {
    name: "a random UUID that is taken out of `crypto` is not found",
    file: `${lint}/rules/noRandomUuid.ts`,
    before: '"ObjectPattern > Property"',
    after: '"ObjectExpression > Property"',
  },
  {
    name: "a random UUID with another name is not found",
    file: `${lint}/rules/noRandomUuid.ts`,
    before: "imported.name === NAME",
    after:
      "imported.name === NAME && imported.parent.type === AST_NODE_TYPES.Program",
  },
  {
    name: "an assertion makes an ID, and nobody says so",
    file: `${lint}/rules/noUncheckedId.ts`,
    before:
      'context.report({ node, messageId: "unchecked" });\n      }\n\n      checkAny(node);',
    after: "checkAny(node);\n      }\n\n      checkAny(node);",
  },
  {
    name: "the promise of an `any`, or a list of it, counts as checked",
    file: `${lint}/utils/createJudge.ts`,
    before: "...listArguments(from, to),",
    after: "",
  },
  {
    name: "an `any` inside of an object counts as checked",
    file: `${lint}/utils/createJudge.ts`,
    before: "...listProperties(from, to),",
    after: "",
  },
  {
    name: "an `any` under a name that nobody knows counts as checked",
    file: `${lint}/utils/createJudge.ts`,
    before: "...listNames(from, to),",
    after: "",
  },
  {
    name: "an ID that is not there counts as checked",
    file: `${lint}/utils/createJudge.ts`,
    before: "return [[undefined, wanted]];",
    after: "return [];",
  },
  {
    name: "the state that an assertion leaves out is reported",
    file: `${lint}/utils/createJudge.ts`,
    before: "(to) => isClose(part, to)",
    after: "() => true",
  },
  {
    name: "an empty list is reported",
    file: `${lint}/utils/createJudge.ts`,
    before: "new Set([Never, Null, Undefined])",
    after: "new Set([Null, Undefined])",
  },
  {
    name: "an ID in a list of a type is not found",
    file: `${lint}/utils/createHolds.ts`,
    before: "isReference(type) ? checker.getTypeArguments(type) : []",
    after: "isReference(type) ? [] : []",
  },
  {
    name: "an ID in a property of a type is not found",
    file: `${lint}/utils/createHolds.ts`,
    before: "checker.getTypeOfSymbol(property)",
    after: "checker.getStringType()",
  },
  {
    name: "an ID in a record is not found",
    file: `${lint}/utils/createHolds.ts`,
    before: "[info.keyType, info.type]",
    after: "[info.keyType, info.keyType]",
  },
  {
    name: "an ID behind a few others is not found",
    file: `${lint}/utils/createHolds.ts`,
    before: "const LIMIT = 1000;",
    after: "const LIMIT = 3;",
  },
  {
    name: "the places of a tuple have no names",
    file: `${lint}/rules/noPlainId.ts`,
    before: "check(label, elementType);",
    after: "check(elementType, elementType);",
  },
  {
    name: "a cast that the compiler does not need is reported",
    file: `${lint}/rules/noUncheckedId.ts`,
    before: "!checker.isTypeAssignableTo(from, to) &&",
    after: "",
  },
  {
    name: "two types are compared though their arguments mean something else",
    file: `${lint}/utils/createJudge.ts`,
    before: "from.target === to.target ||",
    after: "from.target !== undefined ||",
  },
  {
    name: "a connection counts as something with an ID in it",
    file: `${lint}/utils/createHolds.ts`,
    before: "if (isTool(type)) {",
    after: "if (isTool(type) && isId(type)) {",
  },
  {
    name: "a part of a table moves, and the links to the table are lost",
    file: `${cli}/sql/writePostgres.ts`,
    before: "relispartition OR relkind NOT IN ('r', 'p')",
    after: "relkind NOT IN ('r', 'p')",
  },
  {
    name: "a view moves, and the links to its table are lost",
    file: `${cli}/sql/writePostgres.ts`,
    before: "relispartition OR relkind NOT IN ('r', 'p')",
    after: "relispartition",
  },
  {
    name: "the rest of the transaction cannot wait for a foreign key",
    file: `${cli}/sql/writePostgres.ts`,
    before: "IF late <> '{}' THEN",
    after: "IF late IS NULL THEN",
  },
  {
    name: "a column with two names stands where it stood last, in Postgres",
    file: `${cli}/sql/writePostgres.ts`,
    before: "SELECT min(spot) AS spot",
    after: "SELECT max(spot) AS spot",
  },
  {
    name: "a column with two names stands where it stood last, in SQLite",
    file: `${cli}/sql/writeSqlite.ts`,
    before: "SELECT min(spot) AS spot",
    after: "SELECT max(spot) AS spot",
  },
  {
    name: "the lock advises what Mint refuses",
    file: `${cli}/utils/listLost.ts`,
    before: "isOwn(look)",
    after: 'look.form !== "typeid"',
  },
  {
    name: "a foreign key that can wait cannot any more after the move",
    file: `${cli}/sql/writePostgres.ts`,
    before: "THEN 'DEFERRABLE INITIALLY IMMEDIATE' ELSE",
    after: "THEN 'NOT DEFERRABLE' ELSE",
  },
  {
    name: "the counter is read before the clock of the app is asked",
    file: `${inside}/createSource.ts`,
    before: "    count += 1;",
    after: "    const last = count;\n    now();\n    count = last + 1;",
  },
  {
    name: "drizzle-kit runs the first statement for SQLite, and says all went well",
    file: `${cli}/sql/writeSqlite.ts`,
    before: '"\\n--> statement-breakpoint\\n"',
    after: '"\\n\\n"',
  },
  {
    name: "a good check is blamed for two kinds of bare UUIDs",
    file: `${core}/testing/internal/readTarget.ts`,
    before: "if (kind.prefix === mine.prefix) {",
    after: "if (kind === mine) {",
  },
  {
    name: "kinds that were declared with `as const` are refused",
    file: `${core}/types/Renamed.ts`,
    before: 'was: readonly (Spec<"hex">',
    after: 'was: (Spec<"hex">',
    isAboutTypes: true,
  },
  {
    name: "a function gets an ID out of an `any`, and nobody says so",
    file: `${lint}/utils/createGiven.ts`,
    before: "if (callee.flags === ts.TypeFlags.Any) {",
    after: "if (callee.flags === ts.TypeFlags.Never) {",
  },
  {
    name: "a function that a promise of an `any` calls is not looked at",
    file: `${lint}/utils/createGiven.ts`,
    before: "return checker.getTypeOfSymbolAtLocation(parameter, place);",
    after: "return undefined;",
  },
  {
    name: "whoever takes every function is said to give an `any`",
    file: `${lint}/utils/createGiven.ts`,
    before: "parameter === undefined || isRest(parameter)",
    after: "parameter === undefined",
  },
  {
    name: "a parameter that is a string by its default is not found",
    file: `${lint}/utils/isPlainValue.ts`,
    before: 'typeof node.value === "string" || ',
    after: "",
  },
];
