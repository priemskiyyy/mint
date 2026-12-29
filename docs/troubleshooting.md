---
title: Troubleshooting
description: "An ID that does not fit, a type that says never, a phone without random numbers, and what the messages mean."
---

# Troubleshooting

## An ID does not fit

```text
error TS2345: Argument of type 'Id<"user">' is not assignable to parameter of type 'Id<"folder">'.
  Type '"user"' is not assignable to type '"folder"'.
```

Two of them are the wrong way round, or the function wants another one. That is what Mint is for.

When it says `Argument of type 'string'`, nobody has checked that text. Where it comes from outside, [`parse` it](./getting-started.md#from-outside). Where it is an ID already, somebody has written `id: string` on the way, and the type was lost there. [`mint/no-plain-id`](./eslint.md) finds the place.

**Do not write `as Id<"folder">`.** It is a promise that nobody checked, and [a rule](./eslint.md) finds it.

### It is a folder on both sides, and still does not fit

There are two copies of Mint: two versions, or one that [a library has inside](./libraries.md). `pnpm why @priemskiyyy/mint` shows them.

## A prefix does not compile

The reason stands behind `Hint` in the message:

| It says                                | Do                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| `"usr_" is no prefix`                  | Letters from `a` to `z`, with `_` only between them. The `_` behind it comes by itself |
| `Nobody could tell it apart from user` | Give one of the two kinds another prefix                                               |
| `"which" is a function of Mint`        | Call the kind something else. Its prefix can stay                                      |

A prefix in `was` stays taken for ever, because old IDs still come.

## MintError

A wrong ID is never one of these. Each is a mistake in the code or in the platform, and has a `code`:

| `code`            | What happened                                       | Do                                                                                       |
| ----------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `"bad prefix"`    | A prefix that no ID can begin with, from a variable | See above                                                                                |
| `"prefix taken"`  | Two kinds that nobody could tell apart              | Give one of them another prefix                                                          |
| `"name taken"`    | A kind is called `which` or `either`                | Call it something else                                                                   |
| `"no random"`     | The platform has no `crypto.getRandomValues`        | Give `random`. In React Native, [that of `expo-crypto`](./getting-started.md#on-a-phone) |
| `"broken random"` | `random` gave the same bytes twice, or only zeros   | It has to fill the array before it returns, and not in a promise                         |
| `"broken clock"`  | `now` gave no time that an ID can hold              | Give the milliseconds since 1970, such as `Date.now()`                                   |
| `"no id"`         | `at` or `uuid` got a text that is no ID             | Something came past `parse`, often by an `as`. Parse it where it comes in                |

**There is no quiet way out when random numbers are missing.** Two IDs that are equal are worse than an app that says what is wrong.

## `because` is `"broken"`, and the ID looks right

- It has capitals behind the prefix. An ID has one spelling, and that is small letters. When the prefix has them, too, it is `"another kind"`.
- It has a blank or a line break at the end, or was cut off by a column that is too short. A TypeID has its prefix, `_` and 26 signs.
- It has an `i`, `l`, `o` or `u` behind the prefix. Those four are never in an ID, because people mix them up with 1 and 0.
- The first sign behind the prefix is above `7`. That is more than 128 bits.

`mint explain` says which of them it is.

## `parse` says it is fine, and no row is found

The kind has a `was`, and the rows have the old spelling. `parse` gives the new one. [Move the rows](./renaming.md#another-prefix).

## `at` or `create` is not there

`Property 'at' does not exist` means that this kind has no time in it, such as a `uuid()`, and `create` is missing where somebody else makes the IDs. [What each kind can do](./kinds.md#what-each-can-do).

## The time in an ID is ahead

Every ID is greater than the one before. When the clock goes back, or thousands come from one millisecond, the time in an ID runs a little ahead until the clock has caught up.

## A list is not in order

IDs of one process only grow. Two machines have two clocks. When the order between them matters to the millisecond, the database has to count.

Look at how the list is sorted, too: a `foreign()` and a `uuid()` have no time in front.
