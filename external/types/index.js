// types: avro-registry/types, the types the registry holds, by URI, read
// only (README.md beside it).
import { held } from '../../internal/store/index.js'

export async function types (exec) {
  const all = await exec.step('main', r => `Its main read: ${r.length} types.`, async () => (await held(exec)).map(h => h.uri))
  return [`${all.length} ${all.length === 1 ? 'type' : 'types'} in the schema registry.`, ...all].join('\n')
}
