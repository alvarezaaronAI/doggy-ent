import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)))
const script = fileURLToPath(new URL('../ignore-build.sh', import.meta.url))
const emptyTree = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
const repairParent = '34d9ca308f23f626d320ae4778b6d810b245e697'
const repairSubject = 'fix(deploy): repair Admin Vercel build guard'
const taskParent = '1111111111111111111111111111111111111111'

test('both projects retain the production alignment exclusions without blocking main', () => {
  const storefront = JSON.parse(readFileSync(new URL('../../client/vercel.json', import.meta.url)))
  const branches = [
    'dev-main', 'release/v0.1.2', 'chore/reconcile-v0.1.2',
    'release/google-sign-in', 'release/google-sign-in-pilot',
    'release/admin-blueprint-link', 'release/admin-native-blueprint',
    'release/blueprint-complete-coverage', 'release/admin-signin-feedback',
    'release/admin-manual-receipt-draft',
  ]
  for (const project of [config, storefront]) {
    for (const branch of branches) assert.equal(project.git.deploymentEnabled[branch], false, branch)
    assert.notEqual(project.git.deploymentEnabled.main, false)
  }
})

test('the ignored-build command fits the Vercel schema and runs the tracked script', () => {
  assert.ok(config.ignoreCommand.length <= 256)
  assert.equal(config.ignoreCommand, 'sh ./ignore-build.sh')
})

test('only reviewed merge parent and subject pairs skip the Admin build in a shallow checkout', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'admin-ignore-build-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (args, input) => execFileSync('git', args, { cwd, input, encoding: 'utf8' }).trim()
  git(['init', '-q', '--object-format=sha1'])
  git(['hash-object', '-w', '-t', 'tree', '--stdin'], '')

  function ignore(parents, subject) {
    const raw = [
      'tree ' + emptyTree, ...parents.map(p => 'parent ' + p),
      'author Fixture <fixture@example.test> 1760000000 +0000',
      'committer Fixture <fixture@example.test> 1760000000 +0000',
      '', subject, '',
    ].join('\n')
    const head = git(['hash-object', '-w', '-t', 'commit', '--stdin'], raw)
    writeFileSync(join(cwd, '.git', 'shallow'), head + '\n')
    git(['update-ref', 'HEAD', head])
    return spawnSync('sh', [script], { cwd }).status
  }

  assert.equal(ignore([repairParent, taskParent], repairSubject), 0)
  assert.equal(ignore(['86b4fedc2767354610f8296bdb94c22db95951f5', taskParent], 'feat(auth): release Google sign-in (#115)'), 0)
  assert.equal(ignore(['5240a6c2f5cfc89b615908632a92792ed3bfda6c', taskParent], 'feat(auth): deploy private Google sign-in pilot'), 0)
  assert.equal(ignore(['8ac4e571d5160b45de4fe2319890855a4d884d0d', taskParent], 'feat(auth): release Google sign-in policies'), 0)
  assert.equal(ignore([taskParent, repairParent], repairSubject), 1)
  assert.equal(ignore([repairParent], repairSubject), 1)
  assert.equal(ignore([repairParent, taskParent], 'fix(admin): update dashboard'), 1)
})
