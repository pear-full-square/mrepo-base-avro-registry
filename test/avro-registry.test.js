// The avro-registry protocol on folders written for it: a work folder, its
// store holding bundles that carry type files, the registry's folder at its
// position. Nothing runs: the store read, each type checked as a contract.
import test from 'brittle'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import Bundle from 'bare-bundle'
import { load, types, get, storeOf, mountOf, placed, carried, listed, contracts, documented } from '../index.js'

// A package placed in a work folder's store: a bundle, its files given.
function pkg (work, name, files) {
  const b = new Bundle()
  for (const [p, v] of Object.entries(files)) b.write(p, Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)))
  const f = join(storeOf(work), `${name}.bundle`)
  mkdirSync(join(f, '..'), { recursive: true })
  writeFileSync(f, b.toBuffer())
}
// An execution as an action sees it: its work folder, its log, its steps.
const exec = work => ({ runtime: { work }, entries: [], log (level, event, line) { if (typeof line !== 'string') throw new Error('not a log entry: a line'); this.entries.push({ level, event, line }) }, step: async function (event, line, fn) { const r = await fn(); this.entries.push({ level: 'verbose', event, line: typeof line === 'function' ? line(r) : line }); return r } })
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
    'haiccing/base/naming: not a valid schema (it names haiccing.gone.missing, which no placed package declares as a contract)',
    'haiccing/base/leaning: not a valid schema (it names haiccing.base.wrong, which is not a contract)'
  ], 'each problem a line: its type, what is wrong')
})

test('avro-registry/load: every placed package\'s types, each a contract, into the registry\'s folder; again, nothing written; the skeleton taken over', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-load-'))
  try {
    pkg(work, 'haiccing/base', { '/types/answer.avsc': ANSWER, '/types/thing.avsc': THING, '/types/README.md': '# not one', '/modules/pear-full-square/some-module/types/inner.avsc': 'not one either' })
    pkg(work, 'haiccing/plain', { '/README.md': '# none' })
    pkg(work, 'splectral/other', { '/types/kind.avsc': KIND })
    const mount = mountOf(work)
    t.alike([storeOf(work), mount, placed(storeOf(work)), carried({ store: storeOf(work), pkg: 'haiccing/base' }).map(c => c.uri)], [join(work, 'packages'), join(work, 'mrepos', 'local', 'avro-registry', 'avro'), ['haiccing/base', 'haiccing/plain', 'splectral/other'], ['haiccing/base/answer', 'haiccing/base/thing']], 'the store, the registry\'s folder at its position, the packages placed, a package\'s own types/')
    // the skeleton, as the warm boot mounts it: one type there already, as carried
    mkdirSync(join(mount, 'haiccing', 'base'), { recursive: true })
    writeFileSync(join(mount, 'haiccing', 'base', 'answer.avsc'), JSON.stringify(ANSWER))
    const e = exec(work)
    t.is(await load(e), `Loaded: the schema registry holds the 3 types of the 3 packages in the store, each a contract.\nAt ${mount}: 2 added, 0 changed, the rest as they were.`, 'loaded: said, what was there left as it was')
    t.alike(e.entries.map(x => x.line), [`The store read, ${storeOf(work)}: 3 packages, 3 type files.`, 'Each checked as a contract: 3 pass, 0 problems.', `Written into ${mount}: 2 added, 0 changed.`], 'its steps, a line each')
    t.alike([listed(mount), JSON.parse(readFileSync(join(mount, 'splectral', 'other', 'kind.avsc'), 'utf8'))], [['haiccing/base/answer', 'haiccing/base/thing', 'splectral/other/kind'], KIND], 'a file a type at its URI, its bytes as carried')
    t.is((await load(exec(work))).split('\n')[1], `At ${mount}: 0 added, 0 changed, the rest as they were.`, 'again: nothing written')
    pkg(work, 'haiccing/base', { '/types/answer.avsc': { ...ANSWER, doc: 'An answer, its next version.' } })
    t.is((await load(exec(work))).split('\n').slice(1).join('\n'), `At ${mount}: 0 added, 1 changed, the rest as they were.\n1 type more there, of packages no longer in the store: left as they are.`, 'a package placed again: its changed type written again; one it no longer carries left, said')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('strict: one type file that is no contract and nothing is loaded, each problem said', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-strict-'))
  try {
    pkg(work, 'haiccing/base', { '/types/answer.avsc': ANSWER, '/types/bare.avsc': { type: 'record', name: 'haiccing.base.bare', fields: [] } })
    pkg(work, 'splectral/other', { '/types/kind.avsc': 'not json at all' })
    await t.exception(load(exec(work)), /not loaded: 2 type files are no contract, of 3 in the store \(strict: nothing loaded\)\nhaiccing\/base\/bare: not documented throughout .*\nsplectral\/other\/kind: not JSON /, 'refused whole, each problem a line')
    t.is(existsSync(mountOf(work)), false, 'nothing written, the one that passed neither')
    await t.exception(load(exec(null)), /no work folder/, 'no work folder: said')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('avro-registry/types, avro-registry/get: what the registry holds by URI; one, what it is, its fingerprint, its schema; an unknown one said', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'registry-read-'))
  try {
    pkg(work, 'haiccing/base', { '/types/answer.avsc': JSON.stringify(ANSWER, null, 2) + '\n', '/types/thing.avsc': THING })
    const mount = mountOf(work)
    t.is(await types(exec(work)), `0 types in the schema registry, at ${mount}.`, 'none before it is loaded')
    await load(exec(work))
    t.is(await types(exec(work)), `2 types in the schema registry, at ${mount}.\nhaiccing/base/answer\nhaiccing/base/thing`, 'listed, by URI')
    const one = await get(exec(work), { uri: ['main', 'haiccing/base/answer'] })
    const print = contracts([file('haiccing/base/answer', ANSWER)]).types[0].fingerprint
    t.alike(one, { message: `haiccing/base/answer: An answer.\nIts fingerprint: ${print}.\n\n${JSON.stringify(ANSWER, null, 2)}`, attachments: [{ name: 'haiccing/base/answer', type: 'string', at: join(mount, 'haiccing', 'base', 'answer.avsc') }] }, 'one: what it is, its fingerprint, its schema as stored; attached, where it is')
    t.is((await get(exec(work), { uri: ['haiccing/base/thing'] })).message.split('\n')[0], 'haiccing/base/thing: A thing.', 'one that names another, the URI written without its layer')
    await t.exception(get(exec(work), { uri: ['main', 'haiccing/base/nope'] }), /unknown type: haiccing\/base\/nope \(not in the schema registry, /, 'unknown: said')
    await t.exception(get(exec(work), { uri: ['main', '.'] }), /no type named: avro-registry\/get <org>\/<package>\/<name>/, 'none named: said')
    await t.exception(get(exec(work), { uri: ['main', '../../x'] }), /not a type's URI/, 'a URI that leaves the folder: refused')
    writeFileSync(join(mount, 'haiccing', 'base', 'loose.avsc'), '{}')
    await t.exception(get(exec(work), { uri: ['main', 'haiccing/base/loose'] }), /not a contract: haiccing\/base\/loose: not a named type/, 'a file there that is no contract: said, not read as one')
  } finally { rmSync(work, { recursive: true, force: true }) }
})
