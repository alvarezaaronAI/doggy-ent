import { readFileSync, writeFileSync } from 'node:fs'
import { pages } from '../src/domains/admin/contentStudio/catalog.js'

const slots = Object.create(null)
for (const { items } of pages) {
  for (const { id, kind } of items) {
    if (!/^[a-z0-9][a-z0-9.-]{0,95}$/.test(id) || slots[id] || !['text', 'image'].includes(kind)) {
      throw new Error('Invalid or duplicate content item: ' + id)
    }
    slots[id] = kind
  }
}
const file = new URL('../../server/src/domains/contentStudio/slots.json', import.meta.url)
const content = JSON.stringify(slots, null, 2) + '\n'
if (process.argv.includes('--write')) writeFileSync(file, content)
else if (readFileSync(file, 'utf8') !== content) throw new Error('Run node client/scripts/sync-content-studio.mjs --write')
console.log(Object.keys(slots).length + ' content slots checked.')
