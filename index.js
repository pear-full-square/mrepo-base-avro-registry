// mrepo-base-avro-registry: its documented methods, a directory each (README.md beside each).
//   external/   the avro-registry protocol's actions: load, types, get
//   internal/   the install's store and the registry's folder; a type file checked as a contract
export { load } from './external/load/index.js'
export { types } from './external/types/index.js'
export { get } from './external/get/index.js'
export { storeOf, mountOf, placed, carried, listed, REGISTRY, LAYER } from './internal/store/index.js'
export { contracts, documented } from './internal/contract/index.js'
