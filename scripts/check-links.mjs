// Checks that every relative link and image in the documents points to a real file.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const files = ['README.md', 'SECURITY.md', ...readdirSync('docs').filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`)]
const broken = files.flatMap((file) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:\]\(|src=")(?!https?:|#|mailto:)([^)"#\s]+)/g)]
    .filter(([, ref]) => !ref.startsWith('../../') && !existsSync(join(dirname(file), ref)))
    .map(([, ref]) => `${file}: ${ref}`),
)
if (broken.length) {
  console.error(`::warning::Broken links: ${broken.join(', ')}`)
  process.exit(1)
}
console.log('Document links are fine.')
