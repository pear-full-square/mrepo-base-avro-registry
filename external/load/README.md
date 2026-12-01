# load

Builds the registry's type data from every package in the install's sources, each type a contract, strictly.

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
- No packages in the sources (none recorded, or none in the folders
  recorded): `no packages in the sources: <folders> (its packages
  manifest's sources)`; a registry with nothing to load cannot
  function, so the boot fails with it.
- An organisation's manifest that is not JSON: `not a manifest: <its
  path> (<why>)`.
- A package's bundle that is none: `not a bundle: <package>, <its
  path> (<why>)`.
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
- **Every package in the sources**, its own `types/<name>.avsc` at any
  depth below `types/` (a declared variant, `types/hook/script.avsc`): types
  are a package's, never a module's. The sources: the folders its own
  packages manifest records; in each, every organisation's folder with
  a `manifest.json`, each package of that organisation it names whose
  bundle is there, as the boot finds one; the first folder holding a
  package wins. A folder not there is said in its first step, the load
  going on. A folder linked after the boot is not read: the manifests
  are written at deploy (sources changing under a live install: not in
  scope).
- **Into its `main`**, one record a load that changes it, the types
  held by `updateOf` (its latest read through `exec.xpath`; each added or written again `{ text }` by
  its URI, the others kept), committed with the request: nothing
  written outside its repository.
- **Changed is another fingerprint**: other bytes with the same
  fingerprint, its descriptions edited, is the same schema, written
  again.
- **Its commissioning, and its refresh**: run by the registry's
  commission as it is deployed and at every start; run again while the
  platform runs, it adds what is missing.
- **Nothing removed**: a type of a package no longer in the sources stays.
- **Bytes written as carried**: the file is the package's, not
  rewritten.
