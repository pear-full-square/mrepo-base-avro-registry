# mrepo-base-avro-registry

The mrepo avro-registry protocol: the schema registry's catalogue, an install's core types, each a contract.

The schema registry holds every core type of the install, a file a type
at its URI, in its own position; every runtime reads a type there, by
its name. The protocol builds that catalogue from the packages in the
install's store, checking each type file as a contract, and reads it:
the types by URI, one with its fingerprint and its schema. Offered by
`haiccing/base-component-avro-registry`.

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
  placed package first; one that is no contract and nothing is loaded,
  each problem said.
- **A contract**: a schema (JSON, valid AVRO), a named type whose name
  is its URI's (`<org>/<package>/<name>`,
  `haiccing.basePackageRuntime.request`), a doc on it and on every
  field all the way down, every type it names declared by a placed
  package and a contract itself.
- **Where every runtime reads** (the human, 2026-11-26: "mount the
  skeleton schema registry in the same location as the proper one"):
  the registry's own position, its `avro` layer's folder,
  `<work>/mrepos/local/avro-registry/avro/<org>/<package>/<name>.avsc`.
  The warm boot mounts the skeleton there, unchecked bytes; the
  registry, deployed into that folder, loads over it.
- **The catalogue is still the folder**, the skeleton's files written
  over: a first cut, not as agreed (`base-docs-vision`, "Solutions":
  the registry starts from the skeleton, replaces it, loads every type
  into its `main`, its visible state; an mrepo asks it for a type it
  does not hold and keeps it in its own `avro` layer).
- **Core types only**: variants are not here (the human, 2026-11-27:
  "Variants don't live here, and global visibility of variants is not
  in scope here").
- **A refresh**: `load` again adds what is missing, a package placed
  since among it, writes again what changed, and leaves the rest.
- **Schema-aware, apart from the warm boot**: what it needs of the
  store's folders is its own copy (`internal/store`); the engine is
  `mycelium-avro`.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): a work folder written for it, bundles in its store: type files checked as contracts, loaded strictly, listed, read; each test by its name in [test/](test/).
