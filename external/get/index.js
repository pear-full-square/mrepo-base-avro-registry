// get: avro-registry/get <URI>, one type of the registry: what it is, its
// fingerprint; its schema attached, by the type the registry declares
// (README.md beside it).
import { primitiveOf } from 'mycelium-avro'
import { held } from '../../internal/store/index.js'
import { contracts } from '../../internal/contract/index.js'

// The type of the schema attached: its package's, the registry component's
// (types/schema.avsc), a record of one field, text, the schema's JSON text.
export const SCHEMA = 'haiccing/base-component-avro-registry/schema'

// A schema's attachment content, written by code made for the schema
// type's structure (a record of one string: its binary is the string's):
// the base64 text of that binary. Fixed, nothing preloaded to write it by
// (base-docs-avro, "Build time and runtime apart"); checked at build time
// against the declared type, in the registry component's types test. A
// schema never changes under its URI, so the fixed writer stays right.
export const schemaWritten = ({ text }) => Buffer.from(primitiveOf('avro/string').toBuffer(text)).toString('base64')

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
  // its schema attached, as it is stored, by its type (the platform gives
  // correct contract information): the wrapper built here, its content by
  // the fixed writer, the bootstrapping exception to an action handing
  // over a value (the registry holds no type to write it by); not also said
  return { message: [`${name}: ${JSON.parse(text).doc}`, `Its fingerprint: ${made.fingerprint}.`].join('\n'), attachments: [{ name, type: SCHEMA, content: schemaWritten({ text }) }] }
}
