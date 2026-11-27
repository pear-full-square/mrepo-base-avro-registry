// types: avro-registry/types, the types the registry holds, by URI, read
// only (README.md beside it).
import { mountOf, listed } from '../../internal/store/index.js'

export async function types (exec) {
  const work = exec.runtime.work
  if (!work) throw new Error('no work folder: the registry\'s folder is not here')
  const mount = mountOf(work)
  const all = await exec.step('folder', r => `The registry's folder read, ${mount}: ${r.length} types.`, async () => listed(mount))
  return [`${all.length} ${all.length === 1 ? 'type' : 'types'} in the schema registry, at ${mount}.`, ...all].join('\n')
}
