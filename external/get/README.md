# get

Reads one type of the schema registry: what it is, its fingerprint, its schema.

## Signature

`get(exec, { uri })`: requested as `avro-registry/get <URI>`, the
type's URI where the URI is, in the registry's mrepo:

```
haicc avro-registry avro-registry/get haiccing/base-package-runtime/request
```

## Arguments

- `uri`: the type's URI, `<org>/<package>/<name>`; the layer's part
  (`main`) of a request not part of it.

## Returns

`<URI>: <what it is>` (its schema's `doc`); `Its fingerprint: <16 hex
digits>.` (CRC-64-AVRO of its canonical form); an empty line, then its
schema as it is stored. Attached: the file, where it is.

## Errors

- No work folder: `no work folder: the registry's folder is not here`.
- None named: `no type named: avro-registry/get <org>/<package>/<name>`.
- A URI the registry does not hold: `unknown type: <URI>`.
- A file there that is no contract: `not a contract: <URI>: <what is
  wrong>`.

## Design

- **Made as a type**, with every type there beside it (what it may
  name): the fingerprint is the type's, not the file's.
- **Reads only**.
