declare const hint: unique symbol;

/**
 * A type no value has. The compiler prints its sentence at the mistake, and the sentence says what to write instead.
 *
 * @example
 * ```ts
 * type Taken = Hint<'"which" is a function of Mint'>;
 * ```
 */
export type Hint<Sentence extends string> = { [hint]: Sentence };
