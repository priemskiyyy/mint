/** Turns a list around, half by half, so that nothing is left in order by accident. */
export const shuffle = <Value>(values: Value[]): Value[] => {
  if (values.length < 2) {
    return values;
  }

  const middle = Math.ceil(values.length / 2);
  const [front, back] = [values.slice(0, middle), values.slice(middle)];

  return [...shuffle(back), ...shuffle(front)];
};
