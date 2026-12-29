# Mint on a phone

It asks Mint the same questions that `pnpm test:everywhere` asks in Node, Bun, a Worker and Chrome, and shows one line for each. It ran on [an iPhone and an Android phone](../../docs/verification.md#phones), and every line said `ok`.

```sh
pnpm install
pnpm build
pnpm --filter example-expo ios
pnpm --filter example-expo android
```

Every line should begin with `ok`. The first line says which phone it is, and whether Hermes runs it. "Share the lines" sends all of them, and the log of the phone has them too.

A phone has no `crypto.getRandomValues` of its own, so `src/ids.ts` gives Mint the one of `expo-crypto`. That is the only line that an app on a phone has to add.

`pnpm test:phone` bundles this app with Metro for iOS and Android and lets Hermes compile it. That is not a phone.
