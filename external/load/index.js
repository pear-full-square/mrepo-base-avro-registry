// load: avro-registry/load, the registry's type data built from the
// install's sources, every package they offer, strictly, into its main
// (README.md beside it).
import { pathOf } from 'mycelium-topic-folder'
import { updateOf } from 'mrepo-base-request'
import { sourcesOf, available, carried, held, MAIN, HELD_TYPE } from '../../internal/store/index.js'
import { contracts } from '../../internal/contract/index.js'
import { existsSync } from 'bare-fs'

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export async function load (exec) {
  const folders = await sourcesOf(exec)
  const packages = available(folders)
  // nothing to load: the registry cannot function, the load fails
  if (!packages.length) throw new Error(`no packages in the sources: ${folders.length ? folders.join(', ') : 'none recorded'} (its packages manifest's sources)`)
  const gone = folders.filter(f => !existsSync(f))
  const files = await exec.step('sources', r => `The sources read, ${count(folders.length, 'folder', 'folders')}${gone.length ? ` (not there: ${gone.join(', ')})` : ''}: ${count(packages.length, 'package', 'packages')}, ${count(r.length, 'type file', 'type files')}.`, async () => packages.flatMap(p => carried(p)))
  const { types, problems } = await exec.step('contracts', r => `Each checked as a contract: ${r.types.length} pass, ${count(r.problems.length, 'problem', 'problems')}.`, async () => contracts(files))
  // Strict: one that is no contract and nothing is loaded; each said.
  if (problems.length) throw new Error([`not loaded: ${count(problems.length, 'type file is', 'type files are')} no contract, of ${files.length} in the sources (strict: nothing loaded)`, ...problems].join('\n'))
  // What it holds already, each with its fingerprint (what it holds was
  // loaded as a contract).
  const there = await exec.step('held', r => `Its main read: ${count(r.size, 'type', 'types')} held.`, async () => {
    const now = await held(exec)
    const prints = new Map(contracts(now).types.map(t => [t.uri, t.fingerprint]))
    return new Map(now.map(h => [h.uri, { bytes: h.bytes, fingerprint: prints.get(h.uri) ?? null }]))
  })
  // A type under a URI it holds: the same bytes, left; the same schema (its
  // fingerprint), its descriptions edited, written again; another schema:
  // refused, nothing loaded (a schema never changes).
  const changed = types.filter(t => there.has(t.uri) && there.get(t.uri).fingerprint !== t.fingerprint)
  if (changed.length) throw new Error([`not loaded: ${count(changed.length, 'type', 'types')} changed under a URI the registry holds (a schema never changes; strict: nothing loaded)`, ...changed.map(t => `${t.uri}: held with fingerprint ${there.get(t.uri).fingerprint ?? 'none (not a contract)'}, in the sources ${t.fingerprint}`)].join('\n'))
  let added = 0
  let again = 0
  const changes = []
  for (const t of types) {
    const h = there.get(t.uri)
    if (h && h.bytes.equals(t.bytes)) continue
    changes.push({ key: t.uri, value: { text: t.bytes.toString() } })
    if (h) again++; else added++
  }
  // one record, the types held changed (updateOf, its latest read through
  // exec.xpath), written by the action; none changed, none written
  if (changes.length) {
    const rec = await updateOf(exec, MAIN, HELD_TYPE, 'types', changes)
    exec.put(pathOf(MAIN, rec.offset), Buffer.from(JSON.stringify(rec) + '\n'))
  }
  exec.log('info', 'loaded', `Into its main: ${added} added, ${again} written again.`)
  const others = [...there.keys()].filter(u => !types.some(t => t.uri === u)).length
  // What is said: the outcome first, then a fact a line.
  return [
    `Loaded: the schema registry holds the ${count(types.length, 'type', 'types')} of the ${count(packages.length, 'package', 'packages')} in the sources, each a contract.`,
    `In its main: ${added} added, ${again} written again (the same schema, its descriptions edited), the rest as they were.`,
    ...(others > 0 ? [`${count(others, 'type', 'types')} more there, of packages no longer in the sources: left as they are.`] : [])
  ].join('\n')
}
