// store: the install's store, where its placed packages are, and the
// registry's folder, where its types are read from (README.md beside it).
import { readFileSync, readdirSync, statSync, existsSync } from 'bare-fs'
import { join, relative } from 'bare-path'
import Bundle from 'bare-bundle'

// The install's store, in its work folder.
export const storeOf = work => join(work, 'packages')
// The registry's folder: its mrepo's position (its unique URI), its avro
// layer's folder. The warm boot mounts its skeleton there, every runtime
// reads a type there.
export const REGISTRY = 'local/avro-registry'
export const LAYER = 'avro'
export const mountOf = work => join(work, 'mrepos', ...REGISTRY.split('/'), LAYER)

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

// The type files in the registry's folder, by URI. -> [uri...]
export function listed (folder, at = folder) {
  if (!existsSync(at)) return []
  return readdirSync(at).sort().flatMap(n => {
    const p = join(at, n)
    if (statSync(p).isDirectory()) return listed(folder, p)
    return n.endsWith('.avsc') ? [relative(folder, p).slice(0, -'.avsc'.length)] : []
  })
}
