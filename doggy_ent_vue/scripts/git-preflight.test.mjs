import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { inspectRepository } from './git-preflight.mjs'

function fixture(run) {
  const directory = mkdtempSync(join(tmpdir(), 'shop-git-test-'))
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args,
  ], { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  try {
    git('init', '-b', 'dev-main')
    git('commit', '--allow-empty', '-m', 'chore: fixture baseline')
    git('update-ref', 'refs/remotes/origin/dev-main', 'HEAD')
    git('update-ref', 'refs/remotes/origin/main', 'HEAD')
    git('switch', '-c', 'feat/test')
    run(directory, git)
  } finally { rmSync(directory, { recursive: true, force: true }) }
}

test('clean unpublished task branch passes without mutating repository', () => fixture((cwd, git) => {
  const before = git('show-ref')
  const result = inspectRepository({ cwd })
  assert.deepEqual(result.blockers, [])
  assert.equal(result.upstream, null)
  assert.equal(result.fetchedNow, false)
  assert.equal(result.sameProductionTree, true)
  assert.equal(git('show-ref'), before)
}))

test('dirty filenames with spaces are detected and never staged', () => fixture((cwd, git) => {
  writeFileSync(join(cwd, 'my pending change.txt'), 'fixture')
  assert.equal(inspectRepository({ cwd }).dirty, true)
  assert.equal(git('diff', '--cached', '--name-only'), '')
}))

test('production/integration branches block starting edits', () => fixture((cwd, git) => {
  git('switch', 'dev-main')
  assert.match(inspectRepository({ cwd }).blockers.join(' '), /create a scoped task branch/)
}))

test('ahead and divergent histories are distinguished without resetting work', () => fixture((cwd, git) => {
  git('commit', '--allow-empty', '-m', 'feat: local fixture')
  assert.equal(inspectRepository({ cwd }).integration.ahead, 1)
  const head = git('rev-parse', 'HEAD')
  git('switch', 'dev-main')
  git('commit', '--allow-empty', '-m', 'fix: integration fixture')
  git('update-ref', 'refs/remotes/origin/dev-main', 'HEAD')
  git('switch', 'feat/test')
  const result = inspectRepository({ cwd })
  assert.equal(result.integration.diverged, true)
  assert.equal(result.integration.behind, 1)
  assert.equal(git('rev-parse', 'HEAD'), head)
}))

test('sensitive staged filenames are reported without contents', () => fixture((cwd, git) => {
  writeFileSync(join(cwd, '.env.private'), 'SYNTHETIC_FIXTURE=never-print-this')
  git('add', '.env.private')
  const result = inspectRepository({ cwd })
  assert.equal(result.sensitivePathCount, 1)
  assert.equal(JSON.stringify(result).includes('never-print-this'), false)
}))

test('detached head and missing integration are explicit blockers', () => fixture((cwd, git) => {
  git('switch', '--detach')
  git('update-ref', '-d', 'refs/remotes/origin/dev-main')
  const result = inspectRepository({ cwd })
  assert.equal(result.branch, null)
  assert.equal(result.integration, null)
  assert.equal(result.blockers.length, 2)
}))

test('failed fresh audit never silently reports cached refs as current', () => fixture(cwd => {
  assert.throws(() => inspectRepository({ cwd, fetch: true }), /No origin remote/)
}))

test('primary branch lag is reported from a task without changing refs', () => fixture((cwd, git) => {
  git('branch', 'main')
  git('commit', '--allow-empty', '-m', 'feat: remote fixture')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  const before = git('show-ref')
  const result = inspectRepository({ cwd })
  assert.equal(result.primaryBranches.find(branch => branch.branch === 'main').state, 'behind')
  assert.equal(result.primaryBranches.find(branch => branch.branch === 'main').behind, 1)
  assert.equal(result.primaryBranches.find(branch => branch.branch === 'dev-main').state, 'synchronized')
  assert.equal(git('show-ref'), before)
}))

test('primary local work and divergence are never labelled synchronized', () => fixture((cwd, git) => {
  git('commit', '--allow-empty', '-m', 'feat: local fixture')
  git('branch', 'main')
  assert.equal(inspectRepository({ cwd }).primaryBranches.find(branch => branch.branch === 'main').state, 'ahead')
  git('switch', 'dev-main')
  git('commit', '--allow-empty', '-m', 'fix: remote fixture')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  git('switch', 'feat/test')
  const before = git('show-ref')
  const branch = inspectRepository({ cwd }).primaryBranches.find(branch => branch.branch === 'main')
  assert.equal(branch.state, 'diverged')
  assert.equal(branch.ahead, 1)
  assert.equal(branch.behind, 1)
  assert.equal(git('show-ref'), before)
}))

test('missing primary refs are explicit, not zero-lag successes', () => fixture((cwd, git) => {
  let branch = inspectRepository({ cwd }).primaryBranches.find(branch => branch.branch === 'main')
  assert.equal(branch.state, 'missing-local')
  assert.equal(branch.ahead, null)
  git('branch', 'main')
  git('update-ref', '-d', 'refs/remotes/origin/main')
  branch = inspectRepository({ cwd }).primaryBranches.find(branch => branch.branch === 'main')
  assert.equal(branch.state, 'missing-remote')
  assert.equal(branch.behind, null)
}))

test('legacy task names remain readable without being the default', () => fixture((cwd, git) => {
  git('branch', '-m', 'codex/feat/legacy')
  assert.deepEqual(inspectRepository({ cwd }).blockers, [])
}))

function pushFixtureBranches(cwd, git) {
  const origin = join(cwd, '.git', 'fixture-origin.git')
  git('init', '--bare', origin)
  git('remote', 'add', 'origin', origin)
  git('branch', 'main', 'dev-main')
  git('push', '-u', 'origin', 'main', 'dev-main', 'feat/test')
}

test('close-out verifies a clean integration checkout only after fetching', () => fixture((cwd, git) => {
  pushFixtureBranches(cwd, git)
  git('switch', 'dev-main')
  git('commit', '--allow-empty', '-m', 'docs: integration-only fixture')
  git('push', 'origin', 'dev-main')
  assert.equal(inspectRepository({ cwd }).synchronization.verified, false)
  const result = inspectRepository({ cwd, fetch: true })
  assert.deepEqual(result.synchronization, { verified: true, blockers: [] })
  assert.ok(result.blockers.some(message => message.includes('Protected/integration')))
  assert.equal(result.production.ahead, 1)
}))

test('close-out distinguishes unpushed commits, dirty edits and a wrong upstream', () => fixture((cwd, git) => {
  pushFixtureBranches(cwd, git)
  assert.equal(inspectRepository({ cwd, fetch: true }).synchronization.verified, true)
  git('commit', '--allow-empty', '-m', 'test: unpushed fixture')
  writeFileSync(join(cwd, 'pending.txt'), 'fixture')
  const result = inspectRepository({ cwd, fetch: true })
  assert.match(result.synchronization.blockers.join(' '), /differs from its origin upstream/)
  assert.match(result.synchronization.blockers.join(' '), /uncommitted or untracked work/)
  git('branch', '--set-upstream-to=origin/dev-main', 'feat/test')
  assert.match(inspectRepository({ cwd, fetch: true }).synchronization.blockers.join(' '), /no matching origin upstream/)
}))

test('sync-check CLI fetches and fails when a primary branch is not aligned', () => fixture((cwd, git) => {
  pushFixtureBranches(cwd, git)
  const invoke = () => spawnSync(process.execPath, [fileURLToPath(new URL('./git-preflight.mjs', import.meta.url)), '--sync-check'],
    { cwd, encoding: 'utf8' })
  assert.equal(invoke().status, 0)
  git('switch', 'main')
  git('commit', '--allow-empty', '-m', 'test: unpushed primary fixture')
  git('switch', 'feat/test')
  const result = invoke()
  assert.equal(result.status, 1, result.stderr)
  assert.match(JSON.parse(result.stdout).synchronization.blockers.join(' '), /main does not match origin \(ahead\)/)
}))
