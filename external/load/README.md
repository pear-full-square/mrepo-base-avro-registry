# load

Builds the schema registry's catalogue from the install's placed packages, each type checked as a contract, strictly.

## Signature

`load(exec)`: requested as `avro-registry/load`, in the registry's
mrepo (an mrepo with a work folder):

```
haicc avro-registry avro-registry/load
```

## Returns

What it did, said, a fact a line: `Loaded: the schema registry holds
the <n> types of the <m> packages in the store, each a contract.`; `At
<folder>: <a> added, <c> changed, the rest as they were.`; where the
folder holds types no placed package carries any more: `<k> types more
there, of packages no longer in the store: left as they are.`

## Errors

- No work folder: `no work folder: the install's store is not here`.
- A type file that is no contract: `not loaded: <k> type files are no
  contract, of <n> in the store (strict: nothing loaded)`, then a line
  each, its URI and what is wrong: `not JSON`, `not a named type`,
  `named <fullname>, which is <its URI>`, `not documented throughout`,
  `not a valid schema (<why>)`.

## Design

- **Strict**: every file checked before any is written; one problem
  and nothing is loaded, the files that passed neither.
- **Every package in the store**, its own `types/<name>.avsc`: types
  are a package's, never a module's.
- **Its commissioning, and its refresh**: run by the registry's
  commission as it is deployed, over the skeleton the warm boot
  mounted; run again while the platform runs, it adds what is missing
  and writes again what changed.
- **Nothing removed**: a type of a package no longer placed stays; a
  runtime that read it keeps what it was told.
- **Bytes written as carried**: the file is the package's, not
  rewritten.
