/** `.array()` of Drizzle 0.45 forgets the type of what it holds. That of 1.0 gives the same column with a depth, and forgets nothing. */
type Arrays<Column, Value> = Column extends {
  array: (size?: number) => infer List;
}
  ? List extends Column
    ? unknown
    : { array: (size?: number) => List & { _: { $type: Value[] } } }
  : unknown;

/** A column of Drizzle that holds `Value` and is called like its key in the table. */
export type Holding<Column, Value> = Arrays<Column, Value> &
  Column & { _: { name: ""; $type: Value } };
