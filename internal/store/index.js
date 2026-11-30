// store: the install's sources, where its packages are, and the
// registry's own data, its types in its main (README.md beside it).
import { readFileSync, readdirSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import Bundle from 'bare-bundle'

// The registry's type data: its main, a file a type at its URI.
export const MAIN = '/main'
export const fileOf = uri => `${MAIN}/${uri}.avsc`
// Its packages manifest, where the folders of the install's sources are
// recorded (the boot writes them, every deploy passes them on).
export const MANIFEST = '/packages/manifest.json'

// The install's sources as the registry's own packages manifest records
// them: the folders, in order (folder:<path>). -> [path...]
// log: none (reads only)
export async function sourcesOf (exec) {
  const { sources = [] } = JSON.parse((await exec.read(MANIFEST)).toString())
  return sources.filter(s => s.startsWith('folder:')).map(s => s.slice('folder:'.length))
}

// Every package the sources offer, as the boot finds one (mrepo-base-boot,
// fetch): in each folder, each organisation's folder holding a
// manifest.json, each package of that organisation it names whose bundle
// is there; the first folder that holds a package wins. A manifest that is
// not JSON fails, saying which. -> [{ pkg, file }], sorted by package
export function available (folders) {
  const out = new Map()
  for (const folder of folders) {
    if (!existsSync(folder)) continue
    for (const org of readdirSync(folder).sort()) {
      const mf = join(folder, org, 'manifest.json')
      if (!existsSync(mf)) continue
      let packages
      // catch: not JSON: said, which manifest
      try { packages = JSON.parse(readFileSync(mf, 'utf8')).packages ?? {} } catch (err) { throw new Error(`not a manifest: ${mf} (${err.message})`, { cause: err }) }
      for (const [pkg, entry] of Object.entries(packages)) {
        const file = join(folder, entry.file)
        if (pkg.split('/')[0] === org && !out.has(pkg) && existsSync(file)) out.set(pkg, file)
      }
    }
  }
  return [...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([pkg, file]) => ({ pkg, file }))
}

// The type files a package's bundle carries: its own, types/<name>.avsc
// at any depth below types/ (a declared variant: types/hook/script.avsc),
// each by its URI, <org>/<package>/<path>. -> [{ uri, file, bytes }]
const TYPE = /^\/types\/((?:[^/]+\/)*[^/]+)\.avsc$/
export function carried ({ pkg, file: at }) {
  let bundle
  // catch: not a bundle: said, which package, which file
  try { bundle = Bundle.from(readFileSync(at)) } catch (err) { throw new Error(`not a bundle: ${pkg}, ${at} (${err.message})`, { cause: err }) }
  const out = []
  for (const file of Object.keys(bundle.files).sort()) {
    const m = TYPE.exec(file)
    if (m) out.push({ uri: `${pkg}/${m[1]}`, file, bytes: bundle.read(file) })
  }
  return out
}

// The types the registry holds, in its main, as an execution reads them:
// each by its URI with its bytes, at any depth: a type of three parts
// (<org>/<package>/<name>), a declared variant one more for each variant
// made in sequence (<org>/<package>/<variant>/<name>, and on); every type
// and subtype unique by its name in the family. -> [{ uri, bytes }], sorted by URI
// log: none (reads only; the action that asks says what it read)
export async function held (exec) {
  const out = []
  // level by level below main, from a type's three parts, until a level holds nothing
  for (let depth = 3; ; depth++) {
    const found = await exec.select(`${MAIN}${'/*'.repeat(depth)}`)
    if (!found.length) break
    for (const [path] of found) {
      if (!path.endsWith('.avsc')) continue
      out.push({ uri: path.slice(MAIN.length + 1, -'.avsc'.length), bytes: await exec.read(path) })
    }
  }
  return out.sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : 0))
}
