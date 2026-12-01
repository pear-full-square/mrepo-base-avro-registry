# mrepo-base-avro-registry

The mrepo avro-registry protocol: the schema registry's type data, an install's core types, each a contract.

The schema registry holds every core type of the install in its `main`,
its visible state, one topic: its latest record's value the document of
the types by URI, a `held-types` (each a `schema`, `{ text }`). The protocol builds that
from every package the install's sources offer, checking each type file as a
contract, and reads it: the types by URI, one with its fingerprint and
its schema. Offered by `haiccing/base-component-avro-registry`.

## Links

- [external](external/)
- [internal](internal/)
- [test](test/)

## Commands

```
haicc avro-registry avro-registry/load
haicc avro-registry avro-registry/types
haicc avro-registry avro-registry/get haiccing/base-package-runtime/request
```

## Design

- **Strict** (the human, 2026-11-27: "I propose to run strict. There is
  no leniency on contracts."): `load` checks every type file of every
  package in the sources first; one that is no contract and nothing is loaded,
  each problem said.
- **A contract**: a schema (JSON, valid AVRO), a named type whose name
  is its URI's (`<org>/<package>/<name>`,
  `haiccing.basePackageRuntime.request`), a doc on it and on every
  field all the way down, every type it names declared by a package
  in the sources and a contract itself.
- **Its type data in its `main`** (the human, 2026-11-27: "the schema
  registry holds the type data in main, it is its visible state"):
  one topic, `/main`, records of the types held (`held-types`, the
  component's type: `{ types: { <uri>: { text } } }`, each a type's
  schema text by its URI), a new record by `updateOf`
  (`mrepo-base-request`'s: its latest read through `exec.xpath`) when a
  load changes what it holds; a package's `types/` gathered at any depth, a declared variant
  at its URI (`haiccing/base-package-runtime/hook/script`); committed
  with the request that loaded it, its history the layer's. Its
  variant, `avro/variants/main`, `.../held-types/record`, laid by the
  component (`base-docs-avro`, "`base` runs on data change records").
- **A schema never changes** (the human: "I am happy with refusal";
  "yes fingerprint, as that is what it is for"): a type in the sources
  with another fingerprint than the one held under its URI is refused,
  nothing loaded; the same fingerprint, its descriptions edited, is
  the same schema, written again.
- **Asked by a runtime**: a runtime converts by its own mrepo's `avro`
  layer; a type it needs and does not hold it requests here, by
  `avro-registry/get` through the link in that layer
  (`mrepo-base-runtime`, `request-type`), and keeps it. The schema is
  attached by the type the registry declares for it,
  `haiccing/base-component-avro-registry/schema`, written by a fixed
  writer and read by the runtime's fixed reader: nothing preloaded
  (`external/get`).
- **Core types only**: variants are not here (the human, 2026-11-27:
  "Variants don't live here, and global visibility of variants is not
  in scope here").
- **From the sources** (the human, 2026-11-28: "The schema registry is
  built from the packages in sources, the packages that can be loaded,
  not those loaded at a moment in time"): the folders its own packages
  manifest's latest records (the boot writes them, every deploy passes them on);
  in each, every organisation's folder with a `manifest.json`, each
  package it names, the first folder holding a package winning.
- **A refresh**: `load` again adds what is missing and leaves the rest.
- **Schema-aware, apart from the warm boot**: what it needs of the
  sources is its own copy (`internal/store`); the engine is
  `mycelium-avro`.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): sources folders written for it, bundles named in their organisations' manifests, an execution standing in for its repository: type files checked as contracts, loaded strictly into its main, listed, read; each test by its name in [test/](test/).
