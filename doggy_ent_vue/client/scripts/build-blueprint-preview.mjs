import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
import { createBlueprintSimulationPlugin } from '../config/blueprintSimulation.js'

const client = fileURLToPath(new URL('../', import.meta.url))
const preview = join(client, 'blueprint-preview')
const blueprint = join(client, 'src/domains/admin/blueprint')
const common = { configFile: false, envDir: false, publicDir: false, logLevel: 'warn' }

function staticBlueprintBoundary() {
  const allowed = new Set([
    join(client, 'src/domains/admin/components/AdminPageHeader.vue'),
    join(client, 'src/domains/admin/utils/adminWorkspace.formatters.js'),
    ...[
      'brand/labrador-pair-template.webp',
      'brand/campaign-black-lab-template.webp',
      'brand/labrador-monogram-v1.webp',
      'brand/galleries/chicken-pack-angle-v1.webp',
      'brand/galleries/beef-pack-angle-v1.webp',
      'brand/galleries/lamb-pack-angle-v1.webp',
      'google-sign-in-button.png',
    ].map(file => join(client, 'src/assets/images', file)),
  ])
  return {
    name: 'isolated-blueprint-preview',
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        for (const id of Object.keys(output.modules)) {
          const file = id.split('?')[0]
          if (file.startsWith(join(client, 'src') + '/') && !file.startsWith(blueprint + '/') && !allowed.has(file)) {
            this.error('Unexpected application module in Blueprint Preview: ' + file)
          }
          if (/\/(node_modules)\/(@stripe|better-auth|@better-auth|@vercel|vue-router)\//.test(file)) {
            this.error('Unexpected runtime dependency in Blueprint Preview: ' + file)
          }
        }
      }
    },
  }
}

const headers = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
}
const directory = await realpath(await mkdtemp(join(tmpdir(), 'doggy-blueprint-preview-')))
const output = join(directory, '.vercel/output')
try {
  await mkdir(output, { recursive: true })
  await build({
    ...common,
    root: preview,
    base: '/',
    plugins: [await createBlueprintSimulationPlugin(), staticBlueprintBoundary(), vue(), tailwindcss()],
    build: { outDir: join(output, 'static'), emptyOutDir: true, sourcemap: false, chunkSizeWarningLimit: 650 },
  })
  await writeFile(join(output, 'config.json'), JSON.stringify({
    version: 3,
    routes: [
      { src: '/.*', headers, continue: true },
      { src: '^/admin/system-blueprint/?$', dest: '/index.html' },
      { handle: 'filesystem' },
    ],
  }, null, 2) + '\n')
  console.log(directory)
} catch (error) {
  await rm(directory, { recursive: true, force: true })
  throw error
}
