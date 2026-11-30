# test/

The tests of mrepo-base-avro-registry, a section per file, each test by its name.

## `avro-registry.test.js`

- a contract: a schema, named by its URI, documented throughout, what it names known; each problem a line, the rest still checked
- a contract on json in its record form: two subtypes, each its own fingerprint; a record whose headers are a map of json passes, named after it
- avro-registry/load: every package the sources offer, its types, each a contract, committed into the registry's main; again, nothing written; a description edited, written again
- types at any depth: a declared variant below types/ gathered by its URI, loaded and held beside the others
- the sources: two folders, in order; a package in both, the first folder's; an organisation's folder without a manifest, and a folder not there, offer nothing
- strict: one type file that is no contract and nothing is loaded; a type changed under a URI it holds refused, nothing loaded
- avro-registry/types, avro-registry/get: what the registry holds by URI; one, what it is, its fingerprint, its schema attached by the registry's type, its content by a fixed writer; an unknown one said
