import type { InvalidTestCase } from "@typescript-eslint/rule-tester";
import { noRandomUuid } from "src/rules/noRandomUuid";
import { ruleTester } from "src/ruleTester.fixture";

const wrong = (code: string): InvalidTestCase<"random", []> => ({
  code,
  errors: [{ messageId: "random" }],
});

ruleTester.run("no-random-uuid", noRandomUuid, {
  valid: [
    "const id = ids.folder.create();",
    "const bytes = crypto.getRandomValues(new Uint8Array(16));",
    'import { randomBytes } from "node:crypto";',
    "const { subtle } = crypto;",
    "crypto[name]();",
    // An own function with this name can do what it wants.
    "const randomUUID = () => ids.folder.create(); randomUUID();",
  ],
  invalid: [
    wrong("const id = crypto.randomUUID();"),
    wrong("const id = globalThis.crypto.randomUUID();"),
    wrong('const id = crypto["randomUUID"]();'),
    wrong("const id = crypto?.randomUUID?.();"),
    wrong("const ids = names.map(crypto.randomUUID);"),
    wrong("const { randomUUID } = crypto; randomUUID();"),
    wrong("const { randomUUID: create } = crypto; create();"),
    wrong('import { randomUUID } from "node:crypto"; randomUUID();'),
    wrong('import { randomUUID as create } from "expo-crypto"; create();'),
    wrong('import crypto from "crypto"; crypto.randomUUID();'),
    wrong('import * as Crypto from "expo-crypto"; Crypto.randomUUID();'),
  ],
});
