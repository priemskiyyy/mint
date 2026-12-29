import type {
  InvalidTestCase,
  TestCaseError,
} from "@typescript-eslint/rule-tester";
import { noUncheckedId } from "src/rules/noUncheckedId";
import { ruleTester } from "src/ruleTester.fixture";

const START = `
import type { EventEmitter } from "node:events";
import { mint, number } from "@priemskiyyy/mint";
import type { Id, IdOf } from "@priemskiyyy/mint";

const ids = mint({ kinds: { folder: "fol", user: "usr", invoice: number() } });

type Folder = { id: Id<"folder">; name: string; owner: { id: Id<"user"> }; parents: Id<"folder">[] };
type Tree = { value: string; children: Tree[] };
type Endless<Value> = { value: Value; next: Endless<Value[]> };
type Row = { name: string; count: number };
type Bill = { id: Id<"folder">; owner: Id<"user">; payer: Id<"user"> | null };
type State = { status: "none" } | { status: "one"; id: Id<"folder"> };

declare const text: string;
declare const response: Response;
declare const sure: boolean;
declare const db: { save: (folder: Folder) => void; tag: (words: TemplateStringsArray) => any };
declare const state: State;
declare const halfway: Id<"folder"> | string;
declare const row: { id: Id<"folder">; owner: string; payer: null };
declare const bill: Bill | undefined;
declare function open(id: Id<"folder">): void;
declare function show<Value>(value: Value): Value;
declare function Card(props: { id: Id<"folder"> }): null;

declare const words: Record<string, string>;

interface Lines<Value> { last: () => Value }
interface Table<Settings, Value> extends Lines<Value> { settings: Settings }
interface View<Props> { (props: Props): null; title?: string }
interface Box<Value> { value: Value }
class Store { #open = new Map<Id<"folder">, string>(); count = this.#open.size }
class Loud extends Store { volume = 1 }

const data = JSON.parse(text);
`;

// A name on one line, for whoever reads which test failed.
const right = (code: string) => ({ name: code, code: START + code });

/** What is reported, in the order of the file. */
const wrong = (
  code: string,
  ...found: string[]
): InvalidTestCase<"unchecked", []> => ({
  name: code,
  code: START + code,
  errors: found.map((part): TestCaseError<"unchecked"> => {
    const before = (START + code).slice(0, (START + code).lastIndexOf(part));

    return {
      messageId: "unchecked",
      line: before.split("\n").length,
      column: before.length - before.lastIndexOf("\n"),
    };
  }),
});

/** Each list brings some 40 functions of its own, and none of them holds an ID. */
const LISTS = Array.from(
  { length: 40 },
  (_, at) => `list${at}: { part${at}: string }[]`,
).join("; ");

ruleTester.run("no-unchecked-id", noUncheckedId, {
  valid: [
    // Who asks the mint gets an ID or an answer.
    right(
      "const id = ids.folder.parse(data.id); if (id.status === 'ok') open(id.id);",
    ),
    right("const { id } = data; if (ids.folder.is(id)) open(id);"),
    right("const found = ids.which(data.id);"),
    right("open(ids.folder.create());"),
    right("const folder: unknown = JSON.parse(text);"),
    // No ID is in there.
    right("const row: Row = JSON.parse(text);"),
    right("const row = JSON.parse(text) as Row;"),
    right("const tree: Tree = JSON.parse(text);"),
    right("const endless: Endless<string> = JSON.parse(text);"),
    right("function Old() { console.log(new.target); }"),
    right("const date: Date = data.date; const names: string[] = data.names;"),
    right("show(data.id); console.log(data.id, `${data.id}`);"),
    right("const nested: Date[] = show([data.date]);"),
    // It is an ID already, and only a little more or less is known about it.
    right(
      'const id = ids.folder.create(); const same = id as Id<"folder">; const less = id as string;',
    ),
    right("const found = [ids.folder.create()] as const;"),
    right("const mine = bill as Bill; const all = [mine, bill] as Bill[];"),
    // What is empty has no ID that is wrong.
    right("const all = [] as Folder[];"),
    right("const none: [] = []; const all = none as Folder[];"),
    right('const all = {} as Record<Id<"folder">, Folder>;'),
    right("const none = { status: 'none' } as State;"),
    right("const maybe = {} as { folder?: Folder };"),
    right(
      "const read = (one: { size: number }) => one as { size: 1; folder?: Folder };",
    ),
    right(
      "const paid = { id: ids.folder.create(), owner: ids.user.create(), payer: null } as Bill;",
    ),
    // It has itself inside, and somewhere that has to end.
    right(
      "type Old = { id: Id<'folder'>; inside: Old[] }; type New = { id: Id<'folder'>; inside: New[] }; const read = (old: Old) => old as New;",
    ),
    // The other half of it is left out, and that is no ID.
    right("const one = state as Extract<State, { status: 'one' }>;"),
    right('const text = halfway as Id<"folder"> | string;'),
    // The compiler takes these without the `as`, so it promises nothing.
    right(
      "const read = <One extends Id<'folder'>>(id: One) => id as Id<'folder'>;",
    ),
    right("const read = <One extends Folder>(all: One[]) => all as Folder[];"),
    right("const all = words as Record<Id<'folder'>, string>;"),
    // Nothing is in there yet.
    right(
      'const read = (name: string) => ({ name, all: [] }) as { name: "new"; all: Folder[] };',
    ),
    // Every ID in a list is good, so the first ones are.
    right(
      'const read = (all: Id<"folder">[]) => all as [Id<"folder">, ...Id<"folder">[]];',
    ),
    right("const read = (store: Store) => store as Loud;"),
    // The `any` of one place is not the ID of another.
    right("const read = (table: Table<any, Folder>): Lines<Folder> => table;"),
    right(
      "const read = (all: Map<any, Folder>): Iterable<[unknown, Folder]> => all;",
    ),
    // It takes a folder, and gives none.
    right("const read = (view: View<any>): View<{ folder: Folder }> => view;"),
    // What a function takes is asked where somebody calls it.
    right("const read = (folder: Folder) => folder.id;"),
    right("const read = { all: (folders: Folder[]) => folders.length };"),
    right("data.forEach((name: string, row: Row, more) => {});"),
    right("[ids.folder.create()].forEach((id: Id<'folder'>) => {});"),
    right(
      "declare const all: Folder[]; all.map((folder: Folder) => folder.id);",
    ),
    right("response.json().then((body: unknown) => ids.folder.parse(body));"),
    right(
      "class Reader { read = (folder: Folder) => folder.id; open(folder: Folder) {} }",
    ),
    // These take every function, and do not say what it gets.
    right(
      "declare function on(run: (...all: any) => void): void; on((folder: Folder) => {});",
    ),
    right(
      "declare function keep<Run extends (...all: any[]) => any>(run: Run): Run; keep((folder: Folder) => {});",
    ),
    right(
      "declare function use<Value = any>(run: (value: Value) => void): void; use((folder: Folder) => {});",
    ),
    right("console.log((folder: Folder) => folder.id);"),
    // Nobody can parse a connection or a table of a library.
    right(
      "const app = globalThis as unknown as { events: EventEmitter<{ open: [Id<'folder'>] }> };",
    ),
    // An `any` where no ID is wanted.
    right(
      "const made = { ...row, name: data.name }; const show = (one: { name: string; id: Id<'folder'> }) => {}; show(made);",
    ),
    right(
      "const base = { name: '' }; const one: { name: string; id: Id<'folder'> } = { ...base, id: ids.folder.create() };",
    ),
  ],
  invalid: [
    // The compiler forgets what `is` said about a part of an `any`. With a name of its own it does not.
    wrong("if (ids.folder.is(data.id)) open(data.id);", "data.id"),
    wrong("const all: Folder[] = show<any[]>([]);", "show<any[]>([])"),
    wrong("const later: Promise<Folder> = response.json();", "response.json()"),
    wrong(
      "const read = (all: Map<string, any>): Map<string, Folder> => all;",
      "all;",
    ),
    wrong("const read = (box: Box<any>): Box<Folder> => box;", "box;"),
    wrong("open(data.id);", "data.id"),
    wrong("open(JSON.parse(text).id);", "JSON.parse(text).id"),
    wrong("const { id } = JSON.parse(text); open(id);", "id);"),
    wrong('const id: Id<"folder"> = data?.folder?.id;', "data?.folder?.id"),
    wrong(
      "const total: IdOf<typeof ids.invoice> = data.invoice;",
      "data.invoice",
    ),
    wrong("const folder: Folder = JSON.parse(text);", "JSON.parse(text)"),
    wrong("const all: Folder[] = JSON.parse(text);", "JSON.parse(text)"),
    {
      ...wrong(
        `const large: { ${LISTS}; last: { folder: Folder } } = JSON.parse(text);`,
        "JSON.parse(text)",
      ),
      name: "an ID behind forty lists",
    },
    wrong(
      'const all: Map<Id<"folder">, string> = JSON.parse(text);',
      "JSON.parse(text)",
    ),
    wrong(
      "const maybe: { folder?: Folder | null } = JSON.parse(text);",
      "JSON.parse(text)",
    ),
    // Under a name that nobody knows, and as the name itself.
    wrong(
      "const all: Record<string, Folder> = JSON.parse(text);",
      "JSON.parse(text)",
    ),
    wrong(
      "const all: { [name: string]: Folder } = JSON.parse(text);",
      "JSON.parse(text)",
    ),
    wrong(
      'const all: Record<Id<"folder">, string> = JSON.parse(text);',
      "JSON.parse(text)",
    ),
    wrong(
      "const all: Partial<Record<string, Folder>> = JSON.parse(text);",
      "JSON.parse(text)",
    ),
    wrong(
      "const all = JSON.parse(text) as Record<string, Folder>;",
      "JSON.parse(text)",
    ),
    // An `any` that has a name in between.
    wrong(
      "const made = { id: data.id, name: '', owner: { id: data.owner }, parents: [] }; db.save(made);",
      "made);",
    ),
    wrong(
      "const read = (): Bill => { const made = { id: ids.folder.create(), owner: data.owner, payer: null }; return made; };",
      "made; }",
    ),
    wrong(
      "const read = async (): Promise<Bill> => { const made = { id: ids.folder.create(), owner: data.owner, payer: null }; return made; };",
      "made; }",
    ),
    wrong(
      "const names = { taxes: data }; const all: Record<string, Folder> = names;",
      "names;",
    ),
    wrong(
      "const made = sure ? { id: data.id } : undefined; const one: { id: Id<'folder'> } | undefined = made;",
      "made;",
    ),
    wrong("const read = (): Folder => JSON.parse(text);", "JSON.parse(text)"),
    wrong(
      "const read = async (): Promise<Folder> => { return response.json(); };",
      "response.json()",
    ),
    wrong(
      "const read = async (): Promise<Folder> => { return await response.json(); };",
      "await response.json()",
    ),
    wrong(
      "db.save({ name: '', owner: { id: data.owner }, id: ids.folder.create(), parents: [data.parent] });",
      "data.owner",
      "data.parent",
    ),
    wrong(
      "const { id, ...rest } = data; db.save({ ...rest, id: ids.folder.create() });",
      "rest, id: ids",
    ),
    wrong(
      "const { id } = data; const folder: { id: Id<'folder'> } = { id };",
      "id };",
    ),
    wrong(
      "const id: Id<'folder'> = sure ? data.id : ids.folder.create();",
      "data.id",
    ),
    wrong("db.save(db.tag`folder`);", "db.tag`folder`"),
    {
      ...wrong("const card = <Card id={data.id} />;", "data.id"),
      filename: "card.tsx",
    },
    // A function that gets its values from an `any`, and says that they are good.
    wrong(
      "const ids = data.map((folder: Folder) => folder.id);",
      "folder: Folder",
    ),
    wrong(
      "const ids = JSON.parse(text).folders.map(({ id }: Folder) => id);",
      "{ id }: Folder",
    ),
    wrong(
      "const later = response.json().then((folder: Folder) => folder.id);",
      "folder: Folder",
    ),
    wrong(
      "const later = response.json().then(function (all: Folder[]) { return all; });",
      "all: Folder[]",
    ),
    wrong(
      "data.forEach((name: string, ...all: Folder[]) => {});",
      "...all: Folder[]",
    ),
    wrong(
      "data.forEach((folder: Folder = data) => {});",
      "folder: Folder = data",
      "data) =>",
    ),
    wrong("data?.map((folder: Folder) => folder.id);", "folder: Folder"),
    wrong(
      "const read = (all: any[]) => all.map((folder: Folder) => folder.id);",
      "folder: Folder",
    ),
    wrong(
      "declare function on(run?: (name: string, folder: any) => void): void; on((name: string, folder: Folder) => {});",
      "folder: Folder",
    ),
    // An assertion says that somebody checked it, and nobody did.
    wrong("const folder = JSON.parse(text) as Folder;", "JSON.parse(text)"),
    wrong(
      "const folder = JSON.parse(text) as unknown as Folder;",
      "JSON.parse(text) as",
    ),
    wrong("const folder = <Folder>(<unknown>data);", "<Folder>"),
    wrong('open(text as Id<"folder">);', "text as"),
    wrong('open(halfway as Id<"folder">);', "halfway as"),
    wrong('const maybe = text as Id<"folder"> | null;', "text as"),
    wrong("const one = { name: '' } as Folder;", "{ name: '' } as"),
    // One good ID says nothing about the one beside it.
    wrong(
      "const one = { id: ids.folder.create(), owner: text } as Bill;",
      "{ id: ids.folder.create()",
    ),
    wrong("const one = row as Bill;", "row as"),
    wrong("const all = [row] as Bill[];", "[row]"),
    wrong("const read = (two: [Bill, typeof row]) => two as Bill[];", "two as"),
    wrong(
      "const all = { first: row } as Record<string, Bill>;",
      "{ first: row }",
    ),
    wrong(
      "function read<Value>(value: Value) { return value as Value & Id<'folder'>; }",
      "value as",
    ),
    wrong("open(text as any);", "text as"),
  ],
});
