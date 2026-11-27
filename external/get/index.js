// get: avro-registry/get <URI>, one type of the registry: what it is, its
// fingerprint; its schema attached (README.md beside it).
import { held } from '../../internal/store/index.js'
import { contracts } from '../../internal/contract/index.js'

export async function get (exec, { uri = ['.'] } = {}) {
  // the type's name, written where the URI is (the layer's part, main, of a
  // request not part of it)
  const parts = uri.join('/').split('/').filter(p => p !== '.')
  const name = (parts[0] === 'main' ? parts.slice(1) : parts).join('/')
  if (name === '') throw new Error('no type named: avro-registry/get <org>/<package>/<name> (avro-registry/types lists them)')
  if (name.split('/').includes('..')) throw new Error(`not a type's URI: ${name}`)
  // made as a type, with every type there (what it may name): its
  // fingerprint, the one of its canonical form
  const all = await exec.step('main', r => `Its main read: ${r.length} types, as contracts.`, async () => held(exec))
  const mine = all.find(h => h.uri === name)
  if (!mine) throw new Error(`unknown type: ${name} (not in the schema registry: avro-registry/types lists what is)`)
  const { types, problems } = contracts(all)
  const made = types.find(t => t.uri === name)
  if (!made) throw new Error(`not a contract: ${problems.find(p => p.startsWith(`${name}:`)) ?? name} (avro-registry/load checks every one)`)
  const text = mine.bytes.toString()
  // its schema attached, a text, as it is stored: not also said
  return { message: [`${name}: ${JSON.parse(text).doc}`, `Its fingerprint: ${made.fingerprint}.`].join('\n'), attachments: [{ name, type: 'avro/string', value: text }] }
}
