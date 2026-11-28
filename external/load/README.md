# load

Builds the schema registry's type data from every package the install's sources offer, each type checked as a contract, strictly.

## Signature

`load(exec)`: requested as `avro-registry/load`, in the registry's
mrepo:

```
haicc avro-registry avro-registry/load
```

## Returns

What it did, said, a fact a line: `Loaded: the schema registry holds
the <n> types of the <m> packages in the sources, each a contract.`; `In
its main: <a> added, <r> written again (the same schema, its
descriptions edited), the rest as they were.`; where it holds types no
package in the sources carries any more: `<k> types more there, of
packages no longer in the sources: left as they are.`

## Errors

- Its packages manifest not there: as reading it fails.
- A type file that is no contract: `not loaded: <k> type files are no
  contract, of <n> in the sources (strict: nothing loaded)`, then a line
  each, its URI and what is wrong: `not JSON`, `not a named type`,
  `named <fullname>, which is <its URI>`, `not documented throughout`,
  `not a valid schema (<why>)`.
- A type changed under a URI it holds: `not loaded: <k> types changed
  under a URI the registry holds (a schema never changes; strict:
  nothing loaded)`, then a line each: `<URI>: held with fingerprint
  <f>, in the sources <g>`.

## Design

- **Strict**: every file checked before any is written; one problem
  and nothing is loaded, the files that passed neither.
- **Every package in the sources**, its own `types/<name>.avsc`: types
  are a package's, never a module's. The sources: the folders its own
  packages manifest records; in each, every organisation's folder with
  a `manifest.json`; the first folder holding a package wins.
- **Into its `main`**, `main/<org>/<package>/<name>.avsc`, committed
  with the request: nothing written outside its repository.
- **Changed is another fingerprint**: other bytes with the same
  fingerprint, its descriptions edited, is the same schema, written
  again.
- **Its commissioning, and its refresh**: run by the registry's
  commission as it is deployed and at every start; run again while the
  platform runs, it adds what is missing.
- **Nothing removed**: a type of a package no longer in the sources stays.
- **Bytes written as carried**: the file is the package's, not
  rewritten.
