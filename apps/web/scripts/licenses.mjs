import { readFileSync, readdirSync, realpathSync, existsSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const app = read('package.json')
const list = new Map(),
  notices = []
function visit(name, cwd, scope) {
  let path
  for (let d = cwd; dirname(d) !== d; d = dirname(d)) {
    const candidate = join(d, 'node_modules', name, 'package.json')
    if (existsSync(candidate)) {
      path = dirname(realpathSync(candidate))
      break
    }
  }
  if (!path) throw Error('Paket tidak ditemukan ' + name)
  const meta = read(join(path, 'package.json'))
  const key = name + '@' + meta.version
  if (list.has(key)) return
  const license = meta.license?.type ?? meta.license ?? 'Periksa'
  const file = readdirSync(path).find((f) => /^licen[sc]e(\.(txt|md))?$/i.test(f))
  if (file) notices.push(key + ' · ' + license + '\n' + readFileSync(join(path, file), 'utf8'))
  list.set(key, {
    name,
    version: meta.version,
    license,
    scope,
    url: 'https://www.npmjs.com/package/' + name + '/v/' + meta.version,
  })
  if (scope !== 'Pengembangan')
    for (const dep of Object.keys(meta.dependencies ?? {}))
      if (!(dep in (meta.optionalDependencies ?? {}))) visit(dep, path, 'Turunan')
}
for (const n of Object.keys(app.dependencies)) visit(n, process.cwd(), 'Aplikasi')
for (const n of Object.keys(app.devDependencies)) visit(n, process.cwd(), 'Pengembangan')
notices.push('shadcn/ui\n' + readFileSync('scripts/shadcn-LICENSE.txt', 'utf8'))
const rows = [...list.values()]
  .map((r) => ({ ...r, scope: r.name in app.dependencies ? 'Aplikasi' : r.scope }))
  .sort((a, b) => a.name.localeCompare(b.name))
rows.push(
  {
    name: 'shadcn/ui',
    version: 'New York v4',
    license: 'MIT',
    scope: 'Aplikasi',
    url: 'https://github.com/shadcn-ui/ui',
  },
  {
    name: '© OpenStreetMap contributors',
    version: 'Tile standar',
    license: 'ODbL 1.0 (data)',
    scope: 'Peta',
    url: 'https://www.openstreetmap.org/copyright',
  },
)
writeFileSync('src/licenses.json', JSON.stringify(rows, null, 2) + '\n')
writeFileSync('public/THIRD-PARTY-NOTICES.txt', notices.join('\n\n-----\n\n'))
console.log(rows.length + ' komponen', [...new Set(rows.map((r) => r.license))])
if (rows.some((r) => r.license === 'Periksa')) throw Error('Lisensi perlu diperiksa')
