/** Always the same numbers for the same seed, from 0 up to but not including `most`. They are for tests, and no secret may come out of them. */
export const createRandom = (seed: number) => {
  // Lehmer's, which stays exact without any bit operation. Zero would stay zero for ever.
  let state = (Math.abs(Math.trunc(seed)) % 2_147_483_646) + 1;

  const draw = (most: number) => {
    state = (state * 48_271) % 2_147_483_647;

    return Math.floor((state / 2_147_483_647) * most);
  };

  // Seeds beside each other begin alike.
  for (let warm = 0; warm < 8; warm += 1) {
    draw(1);
  }

  return draw;
};
