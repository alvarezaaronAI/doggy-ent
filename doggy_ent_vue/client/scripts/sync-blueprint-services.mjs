import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const inventory = join(root, 'client/src/domains/admin/blueprint/data/service-inventory.json')

export function collectBlueprintServices() {
  const result = []
  function walk(directory) {
    for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
      const path = directory + '/' + entry.name
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile() && directory.split('/').includes('services') && /\.(?:js|mjs|ts)$/.test(entry.name)) {
        result.push(path)
      }
    }
  }
  walk('client/src')
  walk('server/src')
  return result.sort()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const current = JSON.stringify(collectBlueprintServices(), null, 2) + '\n'
  if (process.argv[2] === '--write') writeFileSync(inventory, current)
  else if (readFileSync(inventory, 'utf8') !== current) {
    console.error('Blueprint service inventory is stale. Run sync-blueprint-services.mjs --write.')
    process.exitCode = 1
  } else console.log('Blueprint service inventory matches source.')
}
