// store: the install's store, where its placed packages are, and the
// registry's own data, its types in its main (README.md beside it).
import { readFileSync, readdirSync, statSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import Bundle from 'bare-bundle'

// The install's store, in its work folder.
export const storeOf = work => join(work, 'packages')
// The registry's type data: its main, a file a type at its URI.
export const MAIN = '/main'
export const fileOf = uri => `${MAIN}/${uri}.avsc`

// The packages in a store: each bundle, <org>/<package>. -> [name...]
export function placed (store) {
  if (!existsSync(store)) return []
  const out = []
  for (const org of readdirSync(store).sort()) {
    const d = join(store, org)
    if (!statSync(d).isDirectory()) continue
    for (const f of readdirSync(d).sort()) if (f.endsWith('.bundle')) out.push(`${org}/${f.slice(0, -'.bundle'.length)}`)
  }
  return out
}

// The type files a package's bundle carries: its own, types/<name>.avsc,
// each by its URI, <org>/<package>/<name>. -> [{ uri, file, bytes }]
const TYPE = /^\/types\/([^/]+)\.avsc$/
export function carried ({ store, pkg }) {
  const bundle = Bundle.from(readFileSync(join(store, `${pkg}.bundle`)))
  const out = []
  for (const file of Object.keys(bundle.files).sort()) {
    const m = TYPE.exec(file)
    if (m) out.push({ uri: `${pkg}/${m[1]}`, file, bytes: bundle.read(file) })
  }
  return out
}

// The types the registry holds, in its main, as an execution reads them:
// each by its URI with its bytes. -> [{ uri, bytes }], sorted by URI
// log: none (reads only; the action that asks says what it read)
export async function held (exec) {
  const out = []
  for (const [path] of await exec.select(`${MAIN}/*/*/*`)) {
    if (!path.endsWith('.avsc')) continue
    out.push({ uri: path.slice(MAIN.length + 1, -'.avsc'.length), bytes: await exec.read(path) })
  }
  return out.sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : 0))
}
