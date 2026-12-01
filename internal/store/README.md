# store

The install's sources, where its packages are, and the registry's own data, its types in its `main`.

The sources read as files (the runtime's file, path and bundle
libraries), from the folders its packages manifest records; the
registry's data read through the execution, as any action reads its
repository.

## Signature

- `sourcesOf(exec)`: the folders of the install's sources, as its own
  packages manifest's latest (`/packages/manifest`, `sources`;
  `mrepo-base-request`'s `manifestOf`, through `exec.xpath`) records
  them, in order.
- `available(folders)`: every package they offer, as the boot finds
  one: in each folder, each organisation's folder holding a
  `manifest.json`, each package of that organisation it names whose
  bundle is there; the first folder holding a package wins. A manifest
  that is not JSON fails, saying which.
- `carried({ pkg, file })`: the type files a package's bundle carries:
  its own, `types/<name>.avsc` at any depth below `types/`, named
  `<org>/<package>/<path>` (`types/hook/script.avsc`,
  `haiccing/base-package-runtime/hook/script`, a declared variant).
- `held(exec)`: the types the registry holds, its `main`'s latest
  record (read through `exec.xpath`, `mrepo-base-request`'s
  `latestOf`), by URI at any depth: a type, its variant, a variant of that
  (every type and subtype unique by its name: `base-docs-avro`, "Core
  types"); none, or a tombstone: none.

## Returns

- `sourcesOf`: `[<path>...]`.
- `available`: `[{ pkg, file }]`, sorted by package.
- `carried`: `[{ uri, file, bytes }]`, in path order.
- `held`: `[{ uri, bytes }]`, sorted by URI.

## Also exported

- `MAIN`: `/main`, the topic of the types held. `HELD_TYPE`: its
  value's type, `haiccing/base-component-avro-registry/held-types`.
