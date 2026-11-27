# types

Lists the types the schema registry holds, by URI.

## Signature

`types(exec)`: requested as `avro-registry/types`, in the registry's
mrepo:

```
haicc avro-registry avro-registry/types
```

## Returns

`<n> types in the schema registry, at <folder>.`, then a line each, its
URI, sorted.

## Errors

- No work folder: `no work folder: the registry's folder is not here`.

## Design

- **Reads only**: `load` builds it.
- **What is there**, checked or not: before the registry's first load
  the folder is the warm boot's skeleton.
