import fc from "fast-check";

const { MINT_RUNS = "1000", MINT_SEED } = process.env;

// Whoever plants bugs asks the same question twice, and both times it has to be the same one.
if (MINT_SEED !== undefined) {
  fc.configureGlobal({ seed: Number(MINT_SEED) });
}

/** So many random IDs for each law. `MINT_RUNS=100000 pnpm test:unit` asks for more. */
export const RUNS = Number(MINT_RUNS);
