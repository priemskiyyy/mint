---
title: Schemas
description: "Every kind is a Standard Schema with a JSON Schema, and a schema of Zod or Effect when you need that."
---

# Schemas

**Every kind is a schema already.** `ids.folder` is a [Standard Schema](https://standardschema.dev), and so is `ids.either("user", "team")`. Whatever takes one takes the kind as it is: a form, a router, an RPC library, a queue.

```ts
import { mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { user: { prefix: "mbr", was: ["usr"] } } });

ids.user["~standard"].validate("usr_01h2xcejqtf2nbrexx3vqjhp41"); // { value: "mbr_01h2xcejqtf2nbrexx3vqjhp41" }
```

It has a JSON Schema, too, in the way of [Standard JSON Schema](https://standardschema.dev). `input` is what `parse` takes, and `output` what it gives:

```ts
import { mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { user: { prefix: "mbr", was: ["usr"] } } });

const { jsonSchema } = ids.user["~standard"];

jsonSchema.output({ target: "draft-2020-12" });
jsonSchema.input({ target: "openapi-3.0" });
```

Both say the same as the code. A test asks `parse` and [Ajv](https://ajv.js.org) about each text, right and wrong. One value is left that no JSON Schema can refuse: `-0`, for a `number()`.

For a schema of your own, `listPatterns(ids.user, "input")` of `@priemskiyyy/mint/tools` gives the regular expressions.

## Which one to take

| You have                             | Take                                                |
| ------------------------------------ | --------------------------------------------------- |
| A place that takes a Standard Schema | `ids.folder`                                        |
| A `z.object`                         | [`zod(ids.folder)`](#zod)                           |
| A `Schema.Struct`                    | [`folder.schema` of the Effect border](./effect.md) |
| A route of Hono                      | [`param("folder", ids.folder)`](./hono.md)          |

A `z.object` cannot hold a Standard Schema of somebody else, and neither can a `Schema.Struct`. That is why there are two packages for them.

## Zod

<!--@include: ../packages/zod/README.md#page-->
