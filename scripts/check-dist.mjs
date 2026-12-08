// Fails the deployment if the built site would be broken: missing files, manifest, icons or service worker.
import { existsSync, readFileSync } from 'node:fs'

const problems = []
const need = (file, from) => existsSync(`dist/${file}`) || problems.push(`${from} points to a missing file: ${file}`)

for (const page of ['index.html', '404.html', 'sw.js', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'og.png']) need(page, 'The site')

const html = readFileSync('dist/index.html', 'utf8')
for (const [, ref] of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g)) need(ref.slice(2), 'index.html')
if (/(?:src|href)="\/(?!\/)/.test(html)) problems.push('index.html uses a root path that would break under the repository address.')

const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'))
for (const item of [...manifest.icons, ...manifest.screenshots]) need(item.src, 'The manifest')
for (const key of ['name', 'short_name', 'start_url', 'scope', 'display']) if (!manifest[key]) problems.push(`The manifest has no ${key}.`)

if (problems.length) {
  problems.forEach((p) => console.error(`::error::${p}`))
  process.exit(1)
}
console.log('Built site, manifest, icons and service worker look complete.')
