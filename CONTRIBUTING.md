# Contributing

Use Node 22.18, 24.11 or 26 and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm check` before you submit a change, and read its output.

`pnpm check` is everything that the CI runs. It needs a PostgreSQL on the machine, because the tests start one of their own with `initdb` and `pg_ctl`, and stop it again. D1 comes with the dependencies. `pnpm test:everywhere` asks a Worker, Chrome and the Node that runs it. Give it a Bun and every other Node after a change in `packages/core/src/utils`, as its first lines show. [What was checked](docs/verification.md#what-each-check-proves) says what each command proves.

**The TypeID specification is the judge, and never Mint.** `packages/core/src/laws/typeid` has its examples as they were published. Nobody changes them there.

A new check is seen failing once, with a planted bug in `scripts/mutants.mjs`. A new promise begins as a test in `packages/core/src/laws`, before the code.

**No ID of a real person** goes into a test, an issue or a document. Whoever has it can look for them.

## On a real phone

This is the one check that no machine does for us. An emulator of Android said that all is right, and an emulator is no phone. With the phone on a cable:

```sh
pnpm build
cd examples/expo
pnpm ios --device --configuration Release # needs a Mac with Xcode
pnpm android --device --variant release
```

The app shows a line for each question. Share them, and put them into a row in [What was checked](docs/verification.md#phones). A line that begins with `NO` is a bug in Mint or in the engine, and nothing is published before we know which.
