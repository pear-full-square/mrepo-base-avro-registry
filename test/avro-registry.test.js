// The avro-registry protocol on a sources folder written for it, its
// packages' bundles carrying type files, and an execution standing in for
// the registry's repository, its packages manifest recording the folder.
// Nothing runs: the sources read, each type checked as a contract, its
// main written.
import test from 'brittle'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import Bundle from 'bare-bundle'
import { latest, record, pathOf } from 'mycelium-topic-folder'
import { MANIFEST, MANIFEST_TYPE } from 'mrepo-base-request'
import { load, types, get, schemaWritten, SCHEMA, sourcesOf, available, carried, held, MAIN, HELD_TYPE, contracts, documented } from '../index.js'

// A package in a sources folder: a bundle, its files given, named in its
// organisation's manifest.json.
function pkg (src, name, files) {
  const b = new Bundle()
  for (const [p, v] of Object.entries(files)) b.write(p, Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)))
  const org = name.split('/')[0]
  mkdirSync(join(src, org), { recursive: true })
  writeFileSync(join(src, `${name}.bundle`), b.toBuffer())
  const mf = join(src, org, 'manifest.json')
  const m = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : { packages: {} }
  m.packages[name] = { file: `${name}.bundle` }
  writeFileSync(mf, JSON.stringify(m))
}
// An execution as an action sees it: its log, its steps, and its
// repository, here a map of what its main holds, its records (read,
// selected, written: what an action puts is there for the next) and its
// packages manifest's record, recording the sources folders given.
const MANIFEST_AT = pathOf(MANIFEST, 1762732800000)
const exec = (folders, main = new Map()) => ({
  runtime: {},
  main,
  entries: [],
  log (level, event, line) { if (typeof line !== 'string') throw new Error('not a log entry: a line'); this.entries.push({ level, event, line }) },
  step: async function (event, line, fn) { const r = await fn(); this.entries.push({ level: 'verbose', event, line: typeof line === 'function' ? line(r) : line }); return r },
  select: async pattern => {
    if (pattern === `${MANIFEST}/*`) return folders ? [[MANIFEST_AT, {}]] : []
    if (pattern !== `${MAIN}/*`) throw new Error(`selected: ${pattern}`)
    return [...main.keys()].sort().map(k => [k, {}])
  },
  read: async path => {
    if (path === MANIFEST_AT && folders) return Buffer.from(JSON.stringify(record(MANIFEST, MANIFEST_TYPE, { packages: [], sources: [].concat(folders).map(f => `folder:${f}`), store: null }, 1762732800000)))
    if (!main.has(path)) throw new Error(`nothing at ${path}`)
    return main.get(path)
  },
  put: (path, bytes) => { if (!/^\/main\/\d{13}\.json$/.test(path)) throw new Error(`not a record of its main: ${path}`); main.set(path, Buffer.from(bytes)) },
  // a URI read logically, as exec.xpath answers (its XPathRequest): its
  // main's records, or its manifest's, from the latest back, each its
  // contents on content()
  xpath: async function (uri) {
    const at = uri === 'packages/manifest/*' ? (folders ? [MANIFEST_AT] : []) : uri === 'main/*' ? [...main.keys()].sort().reverse() : null
    if (!at) throw new Error(`asked: ${uri}`)
    return { metadata: () => ({ logical: { mode: 'logical' } }), take: async n => Promise.all(at.slice(0, n).map(async p => ({ at: p, kind: 'file', content: async () => JSON.parse((await this.read(p)).toString()) }))) }
  }
})
// What its main holds: its latest record's types, each schema's text by URI.
const typesIn = async main => (await latest(exec(null, main), MAIN))?.value?.types ?? {}
const textOf = async (main, uri) => JSON.parse((await typesIn(main))[uri].text)
const file = (uri, schema) => ({ uri, bytes: Buffer.from(typeof schema === 'string' ? schema : JSON.stringify(schema)) })

// Contracts: named by their URIs, documented throughout; one names another.
const ANSWER = { type: 'record', name: 'haiccing.base.answer', doc: 'An answer.', fields: [{ name: 'a', type: 'string', doc: 'what is answered' }] }
const THING = { type: 'record', name: 'haiccing.base.thing', doc: 'A thing.', fields: [{ name: 'n', type: 'long', doc: 'how many' }, { name: 'answer', type: ['null', 'haiccing.base.answer'], doc: 'its answer, when there is one' }] }
const KIND = { type: 'enum', name: 'splectral.other.kind', doc: 'A kind.', symbols: ['one', 'other'] }

test('a contract: a schema, named by its URI, documented throughout, what it names known; each problem a line, the rest still checked', (t) => {
  t.alike([documented(ANSWER), documented({ ...ANSWER, doc: undefined }), documented({ ...ANSWER, fields: [{ name: 'a', type: 'string' }] }), documented({ ...THING, fields: [{ name: 'in', doc: 'inside', type: { type: 'array', items: { type: 'record', name: 'x.y', fields: [] } } }] })], [true, false, false, false], 'documented: a doc on the type, on every field, all the way down')
  const good = contracts([file('haiccing/base/thing', THING), file('haiccing/base/answer', ANSWER), file('splectral/other/kind', KIND)])
  t.alike([good.problems, good.types.map(c => c.uri), good.types.every(c => /^[0-9a-f]{16}$/.test(c.fingerprint))], [[], ['haiccing/base/thing', 'haiccing/base/answer', 'splectral/other/kind'], true], 'contracts: each with its fingerprint; one that names another made after it, whatever the order')
  const bad = contracts([
    file('haiccing/base/answer', ANSWER),
    file('haiccing/base/broken', 'not json at all'),
    file('haiccing/base/list', ['string']),
    file('haiccing/base/elsewhere', { ...ANSWER, name: 'haiccing.other.elsewhere' }),
    file('haiccing/base/bare', { type: 'record', name: 'haiccing.base.bare', fields: [{ name: 'a', type: 'string' }] }),
    file('haiccing/base/wrong', { type: 'record', name: 'haiccing.base.wrong', doc: 'Wrong.', fields: [{ name: 'a', type: 'no-such-type', doc: 'of no type' }] }),
    file('haiccing/base/naming', { type: 'record', name: 'haiccing.base.naming', doc: 'Naming.', fields: [{ name: 'a', type: 'haiccing.gone.missing', doc: 'of a type nobody declares' }] }),
    file('haiccing/base/leaning', { type: 'record', name: 'haiccing.base.leaning', doc: 'Leaning.', fields: [{ name: 'a', type: 'haiccing.base.wrong', doc: 'of a type that is no contract' }] })
  ])
  t.alike(bad.types.map(c => c.uri), ['haiccing/base/answer'], 'the one that is a contract')
  t.alike(bad.problems.map(p => p.replace(/\(Unexpected.*\)$/, '(…)').replace(/\(invalid name.*\)$/, '(…)')), [
    'haiccing/base/broken: not JSON (…)',
    'haiccing/base/list: not a named type (a record, an enum or a fixed, with its name)',
    'haiccing/base/elsewhere: named haiccing.other.elsewhere, which is haiccing/other/elsewhere (a type\'s name is its URI\'s)',
    'haiccing/base/bare: not documented throughout (a doc on the type and on every field, all the way down)',
    'haiccing/base/wrong: not a valid schema (…)',
    'haiccing/base/naming: not a valid schema (it names haiccing.gone.missing, which no package in the sources declares as a contract)',
    'haiccing/base/leaning: not a valid schema (it names haiccing.base.wrong, which is not a contract)'
  ], 'each problem a line: its type, what is wrong')
})

test('a contract on json in its record form: two subtypes, each its own fingerprint; a record whose headers are a map of json passes, named after it', (t) => {
  const json = (name, more = {}) => ({ type: 'record', logicalType: 'json', name, doc: 'A JSON value.', ...more, fields: [{ name: 'text', type: 'string', doc: 'its JSON text' }] })
  const RECORD = { type: 'record', name: 'haiccing.base.record', doc: 'A container.', fields: [{ name: 'topic', type: ['null', 'string'], default: null, doc: 'where it is' }, { name: 'headers', type: { type: 'map', values: 'haiccing.base.json' }, default: {}, doc: 'its metadata, a JSON value each' }] }
  const got = contracts([file('haiccing/base/record', RECORD), file('haiccing/base/json', json('haiccing.base.json')), file('haiccing/base/value-type/json', json('haiccing.base.valueType.json', { of: 'avro/string' }))])
  t.alike([got.problems, got.types.map(c => c.uri)], [[], ['haiccing/base/record', 'haiccing/base/json', 'haiccing/base/value-type/json']], 'each a contract: the record made after the json it names')
  t.is(new Set(got.types.map(c => c.fingerprint)).size, 3, 'each its own fingerprint: the two json subtypes told apart by their names')
})

test('avro-registry/load: every package the sources offer, its types, each a contract, committed into the registry\'s main; again, nothing written; a description edited, written again', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-load-'))
  try {
    pkg(work, 'haiccing/base', { '/types/answer.avsc': ANSWER, '/types/thing.avsc': THING, '/types/README.md': '# not one', '/modules/pear-full-square/some-module/types/inner.avsc': 'not one either' })
    pkg(work, 'haiccing/plain', { '/README.md': '# none' })
    pkg(work, 'splectral/other', { '/types/kind.avsc': KIND })
    t.alike([await sourcesOf(exec(work)), MAIN, HELD_TYPE, available([work]).map(p => p.pkg), carried(available([work])[0]).map(c => c.uri)], [[work], '/main', 'haiccing/base-component-avro-registry/held-types', ['haiccing/base', 'haiccing/plain', 'splectral/other'], ['haiccing/base/answer', 'haiccing/base/thing']], 'the sources its manifest\'s latest records; its own data its main, one topic, the types held; the packages the sources offer, a package\'s own types/')
    const e = exec(work)
    t.is(await load(e), 'Loaded: the schema registry holds the 3 types of the 3 packages in the sources, each a contract.\nIn its main: 3 added, 0 written again (the same schema, its descriptions edited), the rest as they were.', 'loaded: said')
    t.alike(e.entries.map(x => x.line), ['The sources read, 1 folder: 3 packages, 3 type files.', 'Each checked as a contract: 3 pass, 0 problems.', 'Its main read: 0 types held.', 'Into its main: 3 added, 0 written again.'], 'its steps, a line each')
    const [only] = [...e.main.values()].map(b => JSON.parse(b.toString()))
    t.alike([e.main.size, only.topic, only.headers.valueType, Object.keys(await typesIn(e.main)).sort(), await textOf(e.main, 'splectral/other/kind'), (await held(e)).map(h => h.uri)], [1, '/main', HELD_TYPE, ['haiccing/base/answer', 'haiccing/base/thing', 'splectral/other/kind'], KIND, ['haiccing/base/answer', 'haiccing/base/thing', 'splectral/other/kind']], 'in its main: one record, the types held by URI, each its text as carried; held, by URI')
    t.is(existsSync(join(work, 'mrepos')), false, 'no folder written: its data is its repository\'s')
    t.is((await load(exec(work, e.main))).split('\n')[1], 'In its main: 0 added, 0 written again (the same schema, its descriptions edited), the rest as they were.', 'again: nothing written')
    t.is(e.main.size, 1, 'no record more')
    pkg(work, 'haiccing/base', { '/types/answer.avsc': { ...ANSWER, doc: 'An answer, said better.' } })
    t.is((await load(exec(work, e.main))).split('\n').slice(1).join('\n'), 'In its main: 0 added, 1 written again (the same schema, its descriptions edited), the rest as they were.\n1 type more there, of packages no longer in the sources: left as they are.', 'a description edited: the same fingerprint, written again; a type its package no longer carries left, said')
    t.alike([e.main.size, (await textOf(e.main, 'haiccing/base/answer')).doc, Object.keys(await typesIn(e.main)).length], [2, 'An answer, said better.', 3], 'a new record, its text the package\'s again, the others kept')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('types at any depth: a declared variant below types/ gathered by its URI, loaded and held beside the others', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-depth-'))
  try {
    const SCRIPT = { type: 'record', name: 'haiccing.base.script', doc: 'A script.', fields: [{ name: 'text', type: 'string', doc: 'its text' }] }
    pkg(work, 'haiccing/base', { '/types/script.avsc': SCRIPT, '/types/hook/script.avsc': { ...SCRIPT, name: 'haiccing.base.hook.script', doc: 'A hook.' }, '/types/hook/README.md': '# not one', '/types/boot/hook/script.avsc': { ...SCRIPT, name: 'haiccing.base.boot.hook.script', doc: 'A boot hook.' } })
    t.alike(carried(available([work])[0]).map(c => c.uri), ['haiccing/base/boot/hook/script', 'haiccing/base/hook/script', 'haiccing/base/script'], 'carried: its types/ at any depth, each by its URI')
    const e = exec(work)
    await load(e)
    t.alike([Object.keys(await typesIn(e.main)).sort(), (await held(e)).map(h => h.uri)], [['haiccing/base/boot/hook/script', 'haiccing/base/hook/script', 'haiccing/base/script'], ['haiccing/base/boot/hook/script', 'haiccing/base/hook/script', 'haiccing/base/script']], 'in its main by its URI; held at any depth: a type, its variant, a variant of that')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('the sources: two folders, in order; a package in both, the first folder\'s; an organisation\'s folder without a manifest, and a folder not there, offer nothing', async (t) => {
  const one = mkdtempSync(join(tmpdir(), 'registry-one-'))
  const two = mkdtempSync(join(tmpdir(), 'registry-two-'))
  try {
    pkg(one, 'haiccing/base', { '/types/answer.avsc': ANSWER })
    pkg(two, 'haiccing/base', { '/types/answer.avsc': { ...ANSWER, doc: 'The second folder\'s.' } })
    pkg(two, 'splectral/other', { '/types/kind.avsc': KIND })
    mkdirSync(join(two, 'addons'))
    t.alike(available([one, two, join(one, 'gone')]).map(p => [p.pkg, p.file]), [['haiccing/base', join(one, 'haiccing/base.bundle')], ['splectral/other', join(two, 'splectral/other.bundle')]], 'each package once, the first folder holding it')
    const e = exec([one, two])
    t.is((await load(e)).split('\n')[0], 'Loaded: the schema registry holds the 2 types of the 2 packages in the sources, each a contract.', 'loaded from both')
    t.is(e.entries[0].line, 'The sources read, 2 folders: 2 packages, 2 type files.', 'its first step: the folders, the packages, the type files')
    t.is((await textOf(e.main, 'haiccing/base/answer')).doc, 'An answer.', 'the first folder\'s')
    // as the boot finds a package: its bundle there, in its own organisation's manifest
    const mf = join(one, 'haiccing', 'manifest.json')
    const m = JSON.parse(readFileSync(mf, 'utf8')); m.packages['haiccing/gone'] = { file: 'haiccing/gone.bundle' }; m.packages['splectral/stray'] = { file: 'haiccing/base.bundle' }; writeFileSync(mf, JSON.stringify(m))
    t.alike(available([one, two]).map(p => p.pkg), ['haiccing/base', 'splectral/other'], 'a package whose bundle is not there, or of another organisation than its manifest\'s: not offered')
    const g = exec([join(one, 'gone'), one])
    await load(g)
    t.is(g.entries[0].line, `The sources read, 2 folders (not there: ${join(one, 'gone')}): 1 package, 1 type file.`, 'a folder not there: said, the load goes on')
    writeFileSync(join(two, 'splectral', 'other.bundle'), 'not a bundle')
    await t.exception(load(exec([two])), new RegExp(`not a bundle: splectral/other, ${join(two, 'splectral', 'other.bundle').replace(/[/.]/g, '\\$&')}`), 'a bundle that is none: failed, the package and the file said')
    writeFileSync(join(two, 'splectral', 'manifest.json'), '{ not json')
    await t.exception(load(exec([two])), /not a manifest: .*splectral\/manifest\.json/, 'a manifest that is not JSON: failed, which said')
    await t.exception(load(exec([join(one, 'gone')])), /no packages in the sources: .*gone \(its packages manifest's sources\)/, 'no packages in the sources: the load fails')
    await t.exception(load(exec([])), /no packages in the sources: none recorded/, 'no sources recorded: fails')
  } finally { for (const d of [one, two]) rmSync(d, { recursive: true, force: true }) }
})

test('strict: one type file that is no contract and nothing is loaded; a type changed under a URI it holds refused, nothing loaded', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-strict-'))
  try {
    pkg(work, 'haiccing/base', { '/types/answer.avsc': ANSWER, '/types/bare.avsc': { type: 'record', name: 'haiccing.base.bare', fields: [] } })
    pkg(work, 'splectral/other', { '/types/kind.avsc': 'not json at all' })
    const e = exec(work)
    await t.exception(load(e), /not loaded: 2 type files are no contract, of 3 in the sources \(strict: nothing loaded\)\nhaiccing\/base\/bare: not documented throughout .*\nsplectral\/other\/kind: not JSON /, 'refused whole, each problem a line')
    t.is(e.main.size, 0, 'nothing written, the one that passed neither')
    // loaded, then a type's schema changed in its package
    pkg(work, 'haiccing/base', { '/types/answer.avsc': ANSWER })
    pkg(work, 'splectral/other', { '/types/kind.avsc': KIND })
    await load(e)
    const before = new Map(e.main)
    pkg(work, 'haiccing/base', { '/types/answer.avsc': { ...ANSWER, fields: [...ANSWER.fields, { name: 'more', type: 'long', doc: 'one more' }] } })
    pkg(work, 'haiccing/new', { '/types/fresh.avsc': { type: 'record', name: 'haiccing.new.fresh', doc: 'Fresh.', fields: [] } })
    await t.exception(load(e), /not loaded: 1 type changed under a URI the registry holds \(a schema never changes; strict: nothing loaded\)\nhaiccing\/base\/answer: held with fingerprint [0-9a-f]{16}, in the sources [0-9a-f]{16}$/, 'another schema under a URI it holds: refused, both fingerprints said')
    t.alike([...e.main], [...before], 'nothing loaded: what it held as it was, the new package\'s type not added')
    // what a read depends on is part of a schema's identity: a default changed is another schema
    pkg(work, 'haiccing/base', { '/types/answer.avsc': { ...ANSWER, fields: [{ ...ANSWER.fields[0], default: 'none' }] } })
    await t.exception(load(e), /not loaded: 1 type changed under a URI the registry holds/, 'a default changed: another fingerprint, refused')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('avro-registry/types, avro-registry/get: what the registry holds by URI; one, what it is, its fingerprint, its schema attached by the registry\'s type, its content by a fixed writer; an unknown one said', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-read-'))
  try {
    pkg(work, 'haiccing/base', { '/types/answer.avsc': JSON.stringify(ANSWER, null, 2) + '\n', '/types/thing.avsc': THING })
    const e = exec(work)
    t.is(await types(e), '0 types in the schema registry.', 'none before it is loaded')
    await load(e)
    t.is(await types(exec(null, e.main)), '2 types in the schema registry.\nhaiccing/base/answer\nhaiccing/base/thing', 'listed, by URI; read from its main, no sources needed')
    const one = await get(exec(null, e.main), { uri: ['main', 'haiccing/base/answer'] })
    const print = contracts([file('haiccing/base/answer', ANSWER)]).types[0].fingerprint
    t.alike(one, { message: `haiccing/base/answer: An answer.\nIts fingerprint: ${print}.`, attachments: [{ name: 'haiccing/base/answer', type: SCHEMA, content: schemaWritten({ text: JSON.stringify(ANSWER, null, 2) + '\n' }) }] }, 'one: what it is, its fingerprint; its schema attached by the registry\'s type, the wrapper built, as stored, not also said')
    t.is(SCHEMA, 'haiccing/base-component-avro-registry/schema', 'the type the registry declares for the schema it attaches')
    // (the binary of a record of one string is the string's: its length, then its text)
    t.alike([...Buffer.from(schemaWritten({ text: 'hi' }), 'base64')], [4, 104, 105], 'the fixed writer: the string\'s binary, base64')
    t.is((await get(exec(null, e.main), { uri: ['haiccing/base/thing'] })).message.split('\n')[0], 'haiccing/base/thing: A thing.', 'one that names another, the URI written without its layer')
    await t.exception(get(exec(null, e.main), { uri: ['main', 'haiccing/base/nope'] }), /unknown type: haiccing\/base\/nope \(not in the schema registry: /, 'unknown: said')
    await t.exception(get(exec(null, e.main), { uri: ['main', '.'] }), /no type named: avro-registry\/get <org>\/<package>\/<name>/, 'none named: said')
    await t.exception(get(exec(null, e.main), { uri: ['main', '../../x'] }), /not a type's URI/, 'a URI that leaves it: refused')
    const all = await typesIn(e.main)
    e.main.set(pathOf(MAIN, 1895312345678), Buffer.from(JSON.stringify(record(MAIN, HELD_TYPE, { types: { ...all, 'haiccing/base/loose': { text: '{}' } } }, 1895312345678))))
    await t.exception(get(exec(null, e.main), { uri: ['main', 'haiccing/base/loose'] }), /not a contract: haiccing\/base\/loose: not a named type/, 'a file there that is no contract: said, not read as one')
  } finally { rmSync(work, { recursive: true, force: true }) }
})
