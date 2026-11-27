# store

The install's store, where its placed packages are, and the registry's folder, where its types are read from.

Files only: the runtime's file, path and bundle libraries. Its own copy
of what the warm boot has too (`mrepo-base-warm-boot`, `internal/folders`):
the schema-less and the schema-aware code are apart.

## Signature

- `carried({ store, pkg })`: the type files a package's bundle carries:
  its own, `types/<name>.avsc`, named `<org>/<package>/<name>`.
- `listed(folder)`: the type files in the registry's folder, by URI.

## Returns

- `carried`: `[{ uri, file, bytes }]`, in path order.
- `listed`: `[<URI>...]`, sorted.

## Also exported

- `storeOf(work)`, `mountOf(work)`: `<work>/packages`,
  `<work>/mrepos/local/avro-registry/avro` (the registry's own
  position, its `avro` layer's folder).
- `REGISTRY`, `LAYER`: `local/avro-registry`, `avro`.
- `placed(store)`: the packages in a store, `[<org>/<package>...]`.
