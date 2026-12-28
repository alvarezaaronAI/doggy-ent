import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(resolve(root, file), 'utf8')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })

function parse(value) {
  const numbers = value.split('.').map(Number)
  if (numbers.length !== 3 || numbers.join('.') !== value || numbers.some(n => !Number.isSafeInteger(n) || n < 0)) {
    throw new Error('Expected a numeric major.minor.patch')
  }
  return numbers
}

export function nextVersion(value, kind) {
  const [major, minor, patch] = parse(value)
  if (kind === 'patch') return [major, minor, patch + 1].join('.')
  if (kind === 'minor') return [major, minor + 1, 0].join('.')
  throw new Error('Use patch or minor. A major release requires a separate owner decision.')
}

export function isProductFile(path) {
  if (!/^(client|admin|server|shared|assets)\//.test(path)) return false
  return !/^(client|admin|server)\/(tests|__tests__)\/|\.md$|^(client|admin)\/vercel\.json$/.test(path)
}

export function checkRelease({ before, after, files, notes, target, hostingChanged = false }) {
  const old = parse(before), current = parse(after)
  if (before === after && !hostingChanged && !files.some(isProductFile)) return
  const increased = current[0] === old[0] && (current[1] > old[1] ||
    (current[1] === old[1] && current[2] > old[2]))
  if (!increased || (target !== 'main' && !['patch', 'minor'].some(kind => after === nextVersion(before, kind)))) {
    throw new Error('Product change needs the next patch or minor version. Do not reuse, skip or automatically launch 1.0.')
  }
  const firstEntry = notes.split(/^## /m)[1]?.trim() || ''
  const [heading, ...body] = firstEntry.split('\n')
  const [version, id] = heading.split(' - ')
  if (!files.includes('CHANGELOG.md') || version !== after || !/^(CE|QA)-\d+(?:-\d+)?$/.test(id || '') ||
      !/^(Patch|Minor):\s+\S/.test(body.join('\n').trim())) {
    throw new Error('Add the newest CHANGELOG.md entry: ## X.Y.Z - CE-NNN, then Patch: or Minor: with a reason.')
  }
  if (target !== 'main' && !body.join('\n').trim().startsWith(current[1] === old[1] ? 'Patch:' : 'Minor:')) {
    throw new Error('Changelog reason must match version increment')
  }
}

function check(base, target) {
  if (!/^[a-f0-9]{40}$/.test(base)) throw new Error('Pass the full reviewed base commit SHA')
  const prior = file => git('show', base + ':doggy_ent_vue/' + file)
  const files = git('diff', '--relative', '--no-renames', '--name-only', '-z', base, '--', '.').split('\0')
  // Branch-only preview exclusions do not change the application.
  const config = json => {
    const data = JSON.parse(json)
    if (data.git) delete data.git.deploymentEnabled
    return JSON.stringify(data)
  }
  const hostingChanged = ['client/vercel.json', 'admin/vercel.json'].some(path =>
    files.includes(path) && config(prior(path)) !== config(read(path)))
  checkRelease({ before: prior('VERSION').trim(), after: read('VERSION').trim(),
    files, notes: read('CHANGELOG.md'), target, hostingChanged })
}

function bump(kind, id, reason) {
  if (!/^(CE|QA)-\d+(?:-\d+)?$/.test(id || '') || !reason?.trim() || /[\r\n]/.test(reason)) {
    throw new Error('Provide a tracking ID and single-line release reason')
  }
  const version = nextVersion(read('VERSION').trim(), kind)
  const notes = read('CHANGELOG.md')
  const header = '# Changelog\n'
  if (!notes.startsWith(header) || git('diff', '--name-only', 'HEAD', '--', 'VERSION', 'CHANGELOG.md')) {
    throw new Error('Review pending version or changelog changes before another increment')
  }
  const entry = '## ' + version + ' - ' + id + '\n\n' + (kind === 'patch' ? 'Patch' : 'Minor') + ': ' + reason.trim()
  writeFileSync(resolve(root, 'CHANGELOG.md'), header + '\n' + entry + '\n\n' + notes.slice(header.length).trimStart())
  writeFileSync(resolve(root, 'VERSION'), version + '\n')
  console.log('Prepared v' + version + ' for ' + id + '. Review both files before committing.')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , mode, ...args] = process.argv
  if (mode === 'check') check(...args)
  else if (mode === 'bump') bump(...args)
  else throw new Error('Expected check or bump')
}
