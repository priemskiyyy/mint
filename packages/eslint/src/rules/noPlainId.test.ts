import type { InvalidTestCase } from "@typescript-eslint/rule-tester";
import { noPlainId } from "src/rules/noPlainId";
import { ruleTester } from "src/ruleTester.fixture";

type Wrong = InvalidTestCase<"plain", [{ ignore: string[] }]>;

const wrong = (code: string, ...names: string[]): Wrong => ({
  code,
  errors: names.map((name) => ({
    messageId: "plain",
    data: { name },
  })),
});

ruleTester.run("no-plain-id", noPlainId, {
  valid: [
    'type File = { id: Id<"file">; folderId: Id<"folder"> | null };',
    'const open = (id: Id<"folder">, userIds: Id<"user">[]) => {};',
    "const open = (id: IdOf<typeof ids.folder>) => {};",
    // Nobody checked these yet, and they say so.
    "const read = (id: unknown, text: string) => {};",
    'const id: string = "fol_1";',
    // It ends with the same letters, and is something else.
    "type Bill = { paid: string; grid: string; valid: string; Ids: string };",
    "type Bill = { id: { value: string }; [id]: string; 1: string };",
    "type Known = { id: Map<string, File>; fileId: Promise<string>; ids: db.List<string>; userId };",
    "const make = ({ id }, folderId = null, ...ids) => {};",
    "const make = (folderId = ids.folder.create(), name = '', { id = '' }) => {};",
    // A part of a text is a variable, and nobody checked it yet.
    'const [id = ""] = text.split("/");',
    "class File { id = create(); folderId; readonly fileId = 'one'; [id] = ''; name = '' }",
    "type File = { get name(): string; get id(): Id<'file'>; id(): string; set id(value) };",
    "class File { get id(): Id<'file'> {} get name(): string {} id(): string {} get [id](): string {} }",
    "type Key = { id: keyof File; ids: Set };",
    'type Call = [string, folder: string, id: Id<"folder">];',
    {
      code: "type Call = { traceId: string; requestId: number };",
      options: [{ ignore: ["traceId", "requestId"] }],
    },
  ],
  invalid: [
    wrong("type File = { id: string; name: string };", "id"),
    wrong("type File = { folderId: string };", "folderId"),
    wrong("type File = { folder_id: string };", "folder_id"),
    wrong('type File = { "folder_ids": string[] };', "folder_ids"),
    wrong("type File = { folderID: string };", "folderID"),
    wrong("interface File { id?: string | null }", "id"),
    wrong("type File = { invoiceId: number };", "invoiceId"),
    wrong("const open = (id: string) => {};", "id"),
    wrong(
      "function open(folderId: string, userId?: string) {}",
      "folderId",
      "userId",
    ),
    wrong("function open({ id }: { id: string }) {}", "id"),
    wrong('const open = (id: string = "") => {};', "id"),
    // Without a type it is the one of what stands there.
    wrong('const open = (folderId = "") => {};', "folderId"),
    wrong(
      "function open(folderId = ``, invoiceId = 1) {}",
      "folderId",
      "invoiceId",
    ),
    wrong('class File { constructor(private id = "") {} }', "id"),
    wrong('class File { id = ""; accessor folderId = "" }', "id", "folderId"),
    wrong("type File = { get id(): string };", "id"),
    wrong("class File { get id(): string { return this.#id; } }", "id"),
    wrong("abstract class File { abstract get id(): string }", "id"),
    wrong("const open = (...ids: string[]) => {};", "ids"),
    wrong("type Open = (id: string) => void;", "id"),
    wrong("type Folders = { open(folderId: string): void };", "folderId"),
    wrong("type Names = { [folderId: string]: string };", "folderId"),
    wrong(
      "class File { id: string; constructor(private folderId: string) {} }",
      "id",
      "folderId",
    ),
    wrong("abstract class File { abstract id: string }", "id"),
    wrong(
      'class File { #folderId: string = ""; accessor userId: string = "" }',
      "folderId",
      "userId",
    ),
    wrong("abstract class File { abstract accessor id: string }", "id"),
    wrong(
      "type Call = [folderId: string, userId?: string, ...ids: string[]];",
      "folderId",
      "userId",
      "ids",
    ),
    wrong("type Many = { ids: readonly string[] };", "ids"),
    wrong(
      "type Many = { ids: Array<string>; userIds: ReadonlySet<string> };",
      "ids",
      "userIds",
    ),
    {
      ...wrong("type Call = { traceId: string; id: string };", "id"),
      options: [{ ignore: ["traceId"] }],
    },
  ],
});
