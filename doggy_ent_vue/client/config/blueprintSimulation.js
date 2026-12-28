import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const client = fileURLToPath(new URL('../', import.meta.url))
const blueprint = join(client, 'src/domains/admin/blueprint')

async function loadCatalogue() {
  const server = await createServer({
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: 'warn',
    root: client,
    server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: {
      '@app': join(client, 'src/app'),
      '@admin-private-routes': join(client, 'src/app/router/admin.private.dev.js'),
    } },
    plugins: [{
      name: 'blueprint-route-metadata-only',
      enforce: 'pre',
      load(id) {
        if (/\.(vue|webp)$/.test(id)) return 'export default null'
      },
    }],
  })
  try {
    return (await server.ssrLoadModule('/src/domains/admin/blueprint/blueprintCatalogue.js')).blueprintCatalogue
  } finally {
    await server.close()
  }
}

const simulationIncidents = `
export const issueIsOpen = () => false
const unavailable = () => undefined
export const useBlueprintIncidents = () => ({
  byNode: {}, status: {}, loading: false, saving: false, error: '', checkedAt: null,
  refresh: unavailable, resolve: unavailable,
})
`

export async function createBlueprintSimulationPlugin() {
  const catalogue = await loadCatalogue()
  const catalogueId = '\0blueprint-simulation:catalogue'
  const incidentsId = '\0blueprint-simulation:incidents'
  return {
    name: 'blueprint-simulation',
    enforce: 'pre',
    resolveId(id, importer) {
      if (!importer?.startsWith(blueprint + '/')) return
      if (id === './blueprintCatalogue.js') return catalogueId
      if (id === './useBlueprintIncidents') return incidentsId
    },
    load(id) {
      if (id === catalogueId) return 'export const blueprintCatalogue = ' + JSON.stringify(catalogue)
      if (id === incidentsId) return simulationIncidents
    },
  }
}
