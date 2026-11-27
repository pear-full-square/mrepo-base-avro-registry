// load: avro-registry/load, the registry's catalogue built from the
// install's placed packages, strictly (README.md beside it).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { storeOf, mountOf, placed, carried, listed } from '../../internal/store/index.js'
import { contracts } from '../../internal/contract/index.js'

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export async function load (exec) {
  const work = exec.runtime.work
  if (!work) throw new Error('no work folder: the install\'s store is not here')
  const store = storeOf(work)
  const mount = mountOf(work)
  const packages = placed(store)
  const files = await exec.step('store', r => `The store read, ${store}: ${count(packages.length, 'package', 'packages')}, ${count(r.length, 'type file', 'type files')}.`, async () => packages.flatMap(pkg => carried({ store, pkg })))
  const { types, problems } = await exec.step('contracts', r => `Each checked as a contract: ${r.types.length} pass, ${count(r.problems.length, 'problem', 'problems')}.`, async () => contracts(files))
  // Strict: one that is no contract and nothing is loaded; each said.
  if (problems.length) throw new Error([`not loaded: ${count(problems.length, 'type file is', 'type files are')} no contract, of ${files.length} in the store (strict: nothing loaded)`, ...problems].join('\n'))
  const w = await exec.step('written', r => `Written into ${mount}: ${r.added} added, ${r.changed} changed.`, async () => {
    let added = 0
    let changed = 0
    for (const t of types) {
      const at = join(mount, ...t.uri.split('/')) + '.avsc'
      const there = existsSync(at)
      if (there && readFileSync(at).equals(t.bytes)) continue
      mkdirSync(dirname(at), { recursive: true })
      writeFileSync(at, t.bytes)
      if (there) changed++; else added++
    }
    return { added, changed }
  })
  const others = listed(mount).length - types.length
  // What is said: the outcome first, then a fact a line.
  return [
    `Loaded: the schema registry holds the ${count(types.length, 'type', 'types')} of the ${count(packages.length, 'package', 'packages')} in the store, each a contract.`,
    `At ${mount}: ${w.added} added, ${w.changed} changed, the rest as they were.`,
    ...(others > 0 ? [`${count(others, 'type', 'types')} more there, of packages no longer in the store: left as they are.`] : [])
  ].join('\n')
}
