// get: avro-registry/get <URI>, one type of the registry: what it is, its
// fingerprint, its schema (README.md beside it).
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { mountOf, listed } from '../../internal/store/index.js'
import { contracts } from '../../internal/contract/index.js'

export async function get (exec, { uri = ['.'] } = {}) {
  const work = exec.runtime.work
  if (!work) throw new Error('no work folder: the registry\'s folder is not here')
  const mount = mountOf(work)
  // the type's name, written where the URI is (the layer's part, main, of a
  // request not part of it)
  const parts = uri.join('/').split('/').filter(p => p !== '.')
  const name = (parts[0] === 'main' ? parts.slice(1) : parts).join('/')
  if (name === '') throw new Error('no type named: avro-registry/get <org>/<package>/<name> (avro-registry/types lists them)')
  if (name.split('/').includes('..')) throw new Error(`not a type's URI: ${name}`)
  const fileOf = n => join(mount, ...n.split('/')) + '.avsc'
  const at = fileOf(name)
  if (!existsSync(at)) throw new Error(`unknown type: ${name} (not in the schema registry, ${mount}: avro-registry/types lists what is)`)
  // made as a type, with every type there (what it may name): its
  // fingerprint, the one of its canonical form
  const text = readFileSync(at, 'utf8')
  const all = await exec.step('read', r => `Read ${at}, and the ${r.length} types there, as contracts.`, async () => listed(mount).map(u => ({ uri: u, bytes: readFileSync(fileOf(u)) })))
  const { types, problems } = contracts(all)
  const made = types.find(t => t.uri === name)
  if (!made) throw new Error(`not a contract: ${problems.find(p => p.startsWith(`${name}:`)) ?? name} (avro-registry/load checks every one)`)
  return { message: [`${name}: ${JSON.parse(text).doc}`, `Its fingerprint: ${made.fingerprint}.`, '', text.trimEnd()].join('\n'), attachments: [{ name, type: 'string', at }] }
}
