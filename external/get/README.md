# get

Reads one type of the schema registry: what it is, its fingerprint, its schema, attached by the type the registry declares.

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
digits>.` (CRC-64-AVRO of its contract form). Attached: its schema, as
it is stored in its `main`, named by its URI, of the registry's own type
`haiccing/base-component-avro-registry/schema` (`{ text }`, the
schema's JSON text; the registry component's `types/`): the wrapper
built here, `{ name, type, content }`, its content the base64 text of
the type's binary; what is attached is not also said.

## Errors

- None named: `no type named: avro-registry/get <org>/<package>/<name>`.
- A URI the registry does not hold: `unknown type: <URI>`.
- A file there that is no contract: `not a contract: <URI>: <what is
  wrong>`.

## Also exported

- `SCHEMA`: `haiccing/base-component-avro-registry/schema`.
- `schemaWritten({ text })`: the fixed writer, a schema's attachment
  content: the base64 text of AVRO's binary of a `schema` (a record of
  one string, its binary the string's).

## Design

- **The platform gives correct contract information** (`base-docs-avro`,
  "Data shapes"): the schema attached is typed by the type the registry
  declares for it, not `avro/string`.
- **The bootstrapping exception: a wrapper handed over, not a value**:
  an action hands over a value and the platform writes it by its type
  (`mrepo-base-request`, `wrapped`); the registry holds no type to write
  its own answer by (nothing is preloaded, `base-docs-avro`, "Build
  time and runtime apart"), so `get` hands its attachment already built,
  its content written by code made for the `schema` type (a fixed
  writer, beside the runtime's fixed reader, `mrepo-base-runtime`,
  `schemaRead`), passed on as it is. Checked against the declared type
  at build time, in the registry component's `types` test. A schema
  never changes under its URI: the fixed writer and reader stay right.
- **Made as a type**, with every type there beside it (what it may
  name): the fingerprint is the type's, not the file's.
- **Reads only**.
