# store

The install's store, where its placed packages are, and the registry's own data, its types in its `main`.

The store read as files (the runtime's file, path and bundle
libraries); the registry's data read through the execution, as any
action reads its repository.

## Signature

- `carried({ store, pkg })`: the type files a package's bundle carries:
  its own, `types/<name>.avsc`, named `<org>/<package>/<name>`.
- `held(exec)`: the types the registry holds, read from its `main`.

## Returns

- `carried`: `[{ uri, file, bytes }]`, in path order.
- `held`: `[{ uri, bytes }]`, sorted by URI.

## Also exported

- `storeOf(work)`: `<work>/packages`.
- `MAIN`, `fileOf(uri)`: `/main`, a type's file there,
  `/main/<org>/<package>/<name>.avsc`.
- `placed(store)`: the packages in a store, `[<org>/<package>...]`.
