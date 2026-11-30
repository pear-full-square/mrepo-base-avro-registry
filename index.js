// mrepo-base-avro-registry: its documented methods, a directory each (README.md beside each).
//   external/   the avro-registry protocol's actions: load, types, get
//   internal/   the install's sources and the registry's own data, in its main; a type file checked as a contract
export { load } from './external/load/index.js'
export { types } from './external/types/index.js'
export { get, schemaWritten, SCHEMA } from './external/get/index.js'
export { fileOf, sourcesOf, available, carried, held, MAIN, MANIFEST } from './internal/store/index.js'
export { contracts, documented } from './internal/contract/index.js'
