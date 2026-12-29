import { createTestMint } from "@priemskiyyy/mint/testing";
import { inspect, remint } from "@priemskiyyy/mint/tools";
import { Clock, Context, Effect, Layer } from "effect";
import type { TestOptions } from "src/types/TestOptions";
import type { LooseIds } from "src/types/internal/LooseIds";

type LooseMake = { create: (name: string) => Effect.Effect<string> };

/** The clock that Effect takes when nobody gave another one. */
const LIVE = Context.get(Context.empty(), Clock.Clock);

const NOON = "2027-01-10T12:00:00Z";

const createId = (ids: LooseIds, name: string) => {
  const { [name]: kind } = ids;

  if (typeof kind !== "object" || kind.create === undefined) {
    throw new TypeError(`Mint: there are no IDs of "${name}" to make.`);
  }

  return kind.create();
};

/** The service `Ids` of one mint, with its two layers. */
export const createIds = (ids: LooseIds) => {
  // Two mints of one app are two services. Under one name, the later layer would answer for both.
  const spelled = inspect(ids)
    .map(({ name, form, prefix }) => `${name}=${form}:${prefix}`)
    .join(",");

  class Ids extends Context.Service<Ids, LooseMake>()(
    `@priemskiyyy/mint-effect/Ids(${spelled})`,
  ) {}

  const createMake = (
    createMint: (now: () => number) => LooseIds,
    readTime: (clock: Clock.Clock) => number,
  ): LooseMake => {
    let time = 0;

    const made = createMint(() => time);

    return {
      create: (name) =>
        Clock.clockWith((clock) =>
          Effect.sync(() => {
            // Nothing runs between the two lines, so no other fiber can set another time.
            time = readTime(clock);

            return createId(made, name);
          }),
        ),
    };
  };

  return Object.assign(Ids, {
    layer: Layer.sync(Ids, () => {
      // The clock of a test begins anew, and the IDs of the app never go back in time.
      const other = createMake(
        (now) => remint(ids, { now }),
        (clock) => clock.currentTimeMillisUnsafe(),
      );

      return {
        create: (name) =>
          Clock.clockWith((clock) => {
            if (clock !== LIVE) {
              return other.create(name);
            }

            // The mint of the app itself. Another one would count apart from it, and the IDs of the two would be in no order.
            return Effect.sync(() => createId(ids, name));
          }),
      };
    }),
    test: ({ now = NOON, ...options }: TestOptions = {}) =>
      Layer.sync(Ids, () =>
        createMake(
          (clock) => createTestMint(ids, { ...options, now: clock }),
          (clock) => {
            // The real time is another one in every run.
            if (clock === LIVE) {
              return new Date(now).getTime();
            }

            return clock.currentTimeMillisUnsafe();
          },
        ),
      ),
  });
};
