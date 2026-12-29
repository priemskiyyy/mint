import type { AnyIds } from "@priemskiyyy/mint";
import type { Context, Layer } from "effect";
import type { MakeIds } from "src/types/MakeIds";
import type { NeedsIds } from "src/types/NeedsIds";
import type { TestOptions } from "src/types/TestOptions";

/** The service that makes IDs, and the two layers that give it. */
export type EffectIds<All extends AnyIds> = Context.Service<
  NeedsIds<All>,
  MakeIds<All>
> & {
  /** For the app. The time comes from the `Clock` of Effect, and the random from what `mint()` was given. */
  layer: Layer.Layer<NeedsIds<All>>;
  /** For a test: the same IDs in every run. */
  test: (options?: TestOptions) => Layer.Layer<NeedsIds<All>>;
};
