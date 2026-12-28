import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkRelease, nextVersion } from './release-version.mjs'

const change = { before: '0.1.0', after: '0.1.1', files: ['client/src/View.vue', 'CHANGELOG.md'],
  notes: '# Changelog\n\n## 0.1.1 - CE-017\n\nPatch: footer' }

test('uses numeric increments, resets patches for a minor and never auto-launches', () => {
  assert.equal(nextVersion('0.1.9', 'patch'), '0.1.10')
  assert.equal(nextVersion('0.1.9', 'minor'), '0.2.0')
  for (const version of ['v0.1.2', '0.1', '0.1.01', '0.1.-1']) assert.throws(() => nextVersion(version, 'patch'))
  assert.throws(() => nextVersion('0.9.0', 'major'))
})
test('product and deployment edits require increments, unlike tests or preview branch guards', () => {
  const same = { ...change, after: change.before }
  for (const path of ['client/src/a.vue', 'admin/runtime/gateway.js', 'server/prisma/schema.prisma', 'shared/x.js', 'client/public/x.png']) {
    assert.throws(() => checkRelease({ ...same, files: [path] }))
  }
  const docs = { ...same, files: ['admin/vercel.json', 'server/tests/a.js', 'PROJECT_HANDOFF.md'] }
  checkRelease(docs)
  assert.throws(() => checkRelease({ ...docs, hostingChanged: true }))
})
test('requires a matching changelog, tracking ID and rationale', () => {
  checkRelease(change)
  for (const notes of ['', change.notes.replace('Patch:', 'Minor:'), change.notes.replace('CE-017', '')]) {
    assert.throws(() => checkRelease({ ...change, notes }))
  }
  assert.throws(() => checkRelease({ ...change, files: ['admin/runtime/index.js'] }))
})
test('only a main release can aggregate multiple increments; no downgrade or unapproved major', () => {
  const aggregate = { ...change, before: '0.0.1' }
  assert.throws(() => checkRelease(aggregate))
  checkRelease({ ...aggregate, target: 'main' })
  for (const before of ['0.1.2', '0.2.0', '1.0.0']) assert.throws(() => checkRelease({ ...change, before, target: 'main' }))
})
