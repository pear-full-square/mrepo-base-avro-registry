# contract

Type files checked as contracts, strictly: each a schema, named by its URI, documented throughout, what it names known.

## Signature

- `contracts(files)`: `files` each `{ uri, bytes }`; every one checked.
- `documented(schema)`: a doc on a type and on every field, all the way
  down (records in arrays, maps and unions too).

## Returns

- `contracts`: `{ types, problems }`: `types` each `{ uri, bytes,
  fingerprint }`, those that are contracts, in the order given;
  `problems`, a line each, `<URI>: <what is wrong>`.
- `documented`: true or false.

## Design

- **Every file checked**: a problem does not stop the others; whoever
  asks decides what a problem means (`load`: nothing loaded).
- **What a type names is made first**, whatever the order given; a name
  no file declares, one that names it back, one that is no contract
  itself: a problem of the type that names it.
- **A schema that fails leaves no name behind**: each is made beside
  what is known so far, kept only when it is made whole.
- **The fingerprint**: CRC-64-AVRO of the canonical form
  (`mycelium-avro`).
