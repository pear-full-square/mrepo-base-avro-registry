// contract: type files checked as contracts, strictly: each a schema, named
// by its URI, documented throughout, what it names known (README.md beside
// it).
import { typeOf, uriOf, fingerprint } from 'mycelium-avro'

// A doc on a type and on every field, all the way down.
export function documented (s) {
  if (Array.isArray(s)) return s.every(documented)
  if (!s || typeof s !== 'object') return true
  if (s.type === 'array') return documented(s.items)
  if (s.type === 'map') return documented(s.values)
  if (s.type !== 'record') return true
  return Boolean(s.doc) && (s.fields ?? []).every(f => Boolean(f.doc) && documented(f.type))
}

// The named types a schema refers to and does not define itself.
function refers (schema) {
  const defined = new Set()
  const used = new Set()
  const walk = s => {
    if (typeof s === 'string') { if (s.includes('.')) used.add(s); return }
    if (Array.isArray(s)) return s.forEach(walk)
    if (!s || typeof s !== 'object') return
    if (typeof s.name === 'string' && ['record', 'enum', 'fixed', 'error'].includes(s.type)) defined.add(s.name)
    for (const f of s.fields ?? []) walk(f.type)
    if (s.items) walk(s.items)
    if (s.values) walk(s.values)
    if (s.type && typeof s.type === 'object') walk(s.type)
  }
  walk(schema)
  return [...used].filter(n => !defined.has(n))
}

// contracts([{ uri, bytes }]) -> { types: [{ uri, bytes, fingerprint }],
// problems: [line...] }: every file checked, each problem a line that names
// its type and says what is wrong; a type is in `types` only when it and
// what it names passed. One that names another is made after it, whatever
// the order given.
// log: none (a check; the action that asks says what it found)
export function contracts (files) {
  const problems = []
  const schemas = new Map()
  for (const f of files) {
    let schema
    // catch: not JSON: a problem of that file, said; the others go on
    try { schema = JSON.parse(f.bytes.toString()) } catch (err) { problems.push(`${f.uri}: not JSON (${err.message})`); continue }
    if (!schema || typeof schema !== 'object' || Array.isArray(schema) || typeof schema.name !== 'string') { problems.push(`${f.uri}: not a named type (a record, an enum or a fixed, with its name)`); continue }
    if (uriOf(schema.name) !== f.uri) { problems.push(`${f.uri}: named ${schema.name}, which is ${uriOf(schema.name) ?? 'no URI'} (a type's name is its URI's)`); continue }
    if (!documented(schema)) { problems.push(`${f.uri}: not documented throughout (a doc on the type and on every field, all the way down)`); continue }
    schemas.set(f.uri, { ...f, schema })
  }
  const named = {}
  const made = new Map()
  const failed = new Set()
  const make = (uri, path = []) => {
    if (made.has(uri)) return true
    if (failed.has(uri)) return false
    const s = schemas.get(uri)
    try {
      for (const name of refers(s.schema)) {
        if (name in named) continue
        const other = uriOf(name)
        if (!other || !schemas.has(other)) throw new Error(`it names ${name}, which no package in the sources declares as a contract`)
        if (path.includes(other)) throw new Error(`it names ${name}, which names it back`)
        if (!make(other, [...path, uri])) throw new Error(`it names ${name}, which is not a contract`)
      }
      // made beside what is known so far: a schema that fails leaves no name behind
      const known = { ...named }
      const type = typeOf(s.schema, known)
      Object.assign(named, known)
      made.set(uri, { uri, bytes: s.bytes, fingerprint: fingerprint(type) })
      return true
    } catch (err) {
      // catch: not a schema, or what it names is not: a problem of that type
      failed.add(uri)
      problems.push(`${uri}: not a valid schema (${err.message})`)
      return false
    }
  }
  for (const uri of schemas.keys()) make(uri)
  return { types: files.filter(f => made.has(f.uri)).map(f => made.get(f.uri)), problems }
}
