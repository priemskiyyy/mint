import { foreign, hex, mint, MintError, number, uuid } from "@priemskiyyy/mint";
import type { Declarations, Random } from "@priemskiyyy/mint";
import {
  attack,
  createTestMint,
  fuzz,
  stress,
} from "@priemskiyyy/mint/testing";

const KINDS = {
  user: "usr",
  old: hex("old"),
  member: { prefix: "mbr", was: ["mem", hex("mbr")] },
  device: uuid(),
  customer: foreign("cus_"),
  invoice: number(),
} satisfies Declarations;

/** The same UUID, as TypeID writes it in its own examples. */
const EXAMPLE = {
  uuid: "0188bac7-4afa-78aa-bc3b-bd1eef28d881",
  id: "usr_01h2xcejqtf2nbrexx3vqjhp41",
};

type Options = {
  /** For a place that has none of its own, such as a phone. */
  random?: Random;
  /** How many IDs `stress` makes. A phone is slow. */
  runs?: number;
};

type Check = [what: string, isRight: () => boolean | Promise<boolean>];

const createChecks = ({ random, runs = 100_000 }: Options): Check[] => {
  const ids = mint({
    kinds: KINDS,
    ...(random === undefined ? {} : { random }),
  });

  const test = createTestMint(ids);

  return [
    ["an ID is made and read", () => ids.user.is(ids.user.create())],
    [
      "the example of TypeID is written as TypeID does",
      () => {
        const parsed = ids.user.from(EXAMPLE.uuid);

        return (
          parsed.status === "ok" &&
          parsed.id === EXAMPLE.id &&
          ids.user.uuid(parsed.id) === EXAMPLE.uuid
        );
      },
    ],
    [
      "the time of an ID is now",
      () =>
        Math.abs(ids.user.at(ids.user.create()).getTime() - Date.now()) < 5000,
    ],
    [
      "an ID of another kind is refused",
      () => !ids.user.is(ids.old.create()) && !ids.old.is(ids.user.create()),
    ],
    [
      "an old spelling is read as the new one",
      () => {
        const parsed = ids.member.parse("mem_01h2xcejqtf2nbrexx3vqjhp41");

        return (
          parsed.status === "ok" &&
          parsed.id === "mbr_01h2xcejqtf2nbrexx3vqjhp41"
        );
      },
    ],
    [
      "`which` finds the kind",
      () => {
        const found = ids.which("cus_Nf12");

        return found.status === "ok" && found.kind === "customer";
      },
    ],
    [
      "the IDs of a test are the same everywhere",
      () =>
        test.user.make(1) === "usr_01mbzqgfg0e008000000000001" &&
        test.user.create() === "usr_01mbzqgfg0e1kr1zbkxtcdnk2e",
    ],
    [
      "`attack` finds nothing",
      async () =>
        (await attack({ ids, kind: "user", takes: ids.user.is })).length === 0,
    ],
    [
      "`fuzz` finds nothing",
      async () =>
        (
          await fuzz({
            ids,
            kind: "member",
            takes: (value) => ids.member.parse(value).status === "ok",
          })
        ).length === 0,
    ],
    [
      `${runs} IDs only grow, and their random numbers are random`,
      async () => (await stress({ ids, runs })).length === 0,
    ],
    [
      "a platform without random numbers says so, and nothing worse is taken",
      () => {
        const before = Object.getOwnPropertyDescriptor(globalThis, "crypto");

        try {
          Object.defineProperty(globalThis, "crypto", {
            configurable: true,
            value: undefined,
          });
          mint({ kinds: { user: "usr" } }).user.create();

          return false;
        } catch (error) {
          return error instanceof MintError && error.code === "no random";
        } finally {
          if (before === undefined) {
            Reflect.deleteProperty(globalThis, "crypto");
          } else {
            Object.defineProperty(globalThis, "crypto", before);
          }
        }
      },
    ],
  ];
};

/** One line for each check. A line that starts with NO is a failure. */
export const check = async (options: Options = {}) => {
  const lines: string[] = [];

  for (const [what, isRight] of createChecks(options)) {
    try {
      const isFine = await isRight();

      lines.push(`${isFine ? "ok" : "NO"} ${what}`);
    } catch (error) {
      lines.push(`NO ${what}: ${String(error)}`);
    }
  }

  return lines;
};
