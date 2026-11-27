# types

Lists the types the schema registry holds, by URI.

## Signature

`types(exec)`: requested as `avro-registry/types`, in the registry's
mrepo:

```
haicc avro-registry avro-registry/types
```

## Returns

`<n> types in the schema registry.`, then a line each, its URI, sorted.

## Errors

- None of its own: what its repository says, should it not be read.

## Design

- **Reads only**, its `main`: `load` builds it.
