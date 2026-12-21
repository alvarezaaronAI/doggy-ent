import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import map from '../../../src/domains/admin/blueprint/data/storefront-to-order.json'
import account from '../../../src/domains/admin/blueprint/data/account-verification.json'
import adminAccounts from '../../../src/domains/admin/blueprint/data/admin-accounts.json'
import social from '../../../src/domains/admin/blueprint/data/account-social-sign-in.json'
import wallets from '../../../src/domains/admin/blueprint/data/checkout-wallets.json'
import startup from '../../../src/domains/admin/blueprint/data/storefront-startup.json'
import giving from '../../../src/domains/admin/blueprint/data/giving-campaign.json'
import guide from '../../../src/domains/admin/blueprint/data/storefront-guide.json'
import { maps } from '../../../src/domains/admin/blueprint/blueprintMaps.js'
import schema from '../../../src/domains/admin/blueprint/data/blueprint.schema.json'
import { getBlueprintLayout, pointOnBlueprintPath, projectBlueprintPoint, viewAngles } from '../../../src/domains/admin/blueprint/blueprintGeometry.js'
import { useBlueprintIncidents } from '../../../src/domains/admin/blueprint/useBlueprintIncidents.js'

describe.each(maps)('versioned blueprint: $id', blueprint => {
  it('validates nodes and scenario fields against JSON Schema 2020-12', () => {
    const validate = new Ajv2020({ allErrors: true }).compile(schema)
    expect(validate(blueprint), JSON.stringify(validate.errors)).toBe(true)
    const invalid = structuredClone(blueprint)
    Object.values(invalid.nodes).find(node => node.kind === 'vue').file = 'client/src/action.js'
    expect(validate(invalid)).toBe(false)
  })

  it('ties named Vue files and service boundaries to real files and valid graph references', () => {
    const nodes = Object.entries(blueprint.nodes)
    expect(new Set(blueprint.scenarios.map(scenario => scenario.id)).size).toBe(blueprint.scenarios.length)
    for (const [, node] of nodes) {
      for (const file of [node.file, ...node.related]) expect(existsSync(resolve(process.cwd(), '..', file)), file).toBe(true)
    }
    for (const mode of ['desktop', 'compact']) {
      expect(new Set(nodes.map(([, node]) => node[mode].join(','))).size).toBe(nodes.length)
    }
    for (const edge of Object.values(blueprint.edges)) {
      expect(Object.hasOwn(blueprint.nodes, edge.from)).toBe(true)
      expect(Object.hasOwn(blueprint.nodes, edge.to)).toBe(true)
      expect(edge.from).not.toBe(edge.to)
    }
    for (const scenario of blueprint.scenarios) {
      for (const step of scenario.steps) for (const id of step.edges) expect(Object.hasOwn(blueprint.edges, id)).toBe(true)
      if (scenario.failure) {
        expect(scenario.steps.at(-1).edges.some(id =>
          [blueprint.edges[id].from, blueprint.edges[id].to].includes(scenario.failure))).toBe(true)
      }
    }
  })

  it.each([280, 360, 679, 900, 1380])('keeps nodes in bounds when orbited at width %s', width => {
    const layout = getBlueprintLayout(blueprint, width)
    const angles = viewAngles(layout, { yaw: .32, pitch: .27 })
    for (const p of Object.values(layout.positions)) {
      const [x, y] = projectBlueprintPoint(p, layout, angles)
      expect(x - layout.nodeWidth / 2).toBeGreaterThan(0)
      expect(x + layout.nodeWidth / 2).toBeLessThan(width)
      expect(y).toBeGreaterThan(30)
      expect(y).toBeLessThan(layout.height - 30)
    }
    for (const path of Object.values(layout.paths)) {
      expect(pointOnBlueprintPath(path, 0)).toEqual(path[0])
      expect(pointOnBlueprintPath(path, 1)).toEqual(path.at(-1))
    }
  })
})

describe('scenario semantics', () => {
  const steps = (blueprint, id) => blueprint.scenarios.find(item => item.id === id).steps.flatMap(step => step.edges)

  it('keeps invitation acceptance separate from staff-only management and stops rejected invitations before saving', () => {
    for (const [id, edge] of [['list-accounts', 'list'], ['issue-invitation', 'issue'], ['cancel-invitation', 'cancel']]) {
      expect(steps(adminAccounts, id)[0]).toBe(edge)
      expect(adminAccounts.edges[edge].from).toBe('accounts')
    }
    expect(steps(adminAccounts, 'accept-invitation')).toEqual(['accept', 'read-records', 'save-records', 'accept-result'])
    expect(steps(adminAccounts, 'reject-invitation')).toEqual(['accept', 'read-records', 'accept-result'])
    expect(adminAccounts.edges.accept.from).toBe('invitation-form')
  })

  it('keeps bag restore and independent content ahead of catalog settlement, with Giving after it', () => {
    const first = steps(startup, 'first-visit')
    expect(first.indexOf('restore')).toBeLessThan(first.indexOf('get'))
    expect(first.indexOf('publish')).toBeLessThan(first.indexOf('json'))
    expect(first.indexOf('json')).toBeLessThan(first.indexOf('campaign'))
    expect(steps(startup, 'catalog-retry')).not.toContain('campaign')
    expect(steps(startup, 'catalog-failure').at(-1)).toBe('error')
    const continuation = steps(startup, 'giving-after-catalog-failure')
    expect(continuation.indexOf('error')).toBeLessThan(continuation.indexOf('campaign'))
    expect(steps(startup, 'giving-failure').at(-1)).toBe('giving-error')
    expect(steps(startup, 'giving-retry')).toEqual(['reload-giving', 'giving-result'])
    expect(steps(startup, 'empty-catalog')).not.toContain('error')
  })

  it.each([360, 900])('keeps critical startup wires distinct and out from under unrelated nodes at %s px', width => {
    const layout = getBlueprintLayout(startup, width)
    const angles = viewAngles(layout, { yaw: -.065, pitch: .1 })
    const project = p => projectBlueprintPoint(p, layout, angles)
    const compact = layout.compact
    const edgeIds = ['error', 'retry', 'campaign', 'giving-error', 'reload-giving']
    for (const id of edgeIds) {
      const { from, to } = startup.edges[id]
      for (const [node, point] of Object.entries(layout.positions)) {
        if (node === from || node === to) continue
        const [nx, ny] = project(point)
        for (let i = 0; i < 60; ++i) {
          const [x, y] = project(pointOnBlueprintPath(layout.paths[id], i / 60))
          expect(Math.abs(x - nx) > layout.nodeWidth / 2 - (compact ? 7 : 3) || Math.abs(y - ny) > 29, `${id} / ${node}`).toBe(true)
        }
      }
    }
    const center = id => project(pointOnBlueprintPath(layout.paths[id], .5))
    expect(Math.hypot(...center('error').map((n, i) => n - center('retry')[i]))).toBeGreaterThan(10)
  })

  it('separates a missing campaign from a temporarily unavailable one', () => {
    expect(steps(giving, 'campaign-missing')).not.toContain('render')
    expect(steps(giving, 'campaign-retry')).toContain('retry')
    expect(steps(giving, 'campaign-retry').at(-1)).toBe('render')
  })

  it('separates Add to bag from API traffic and assigns failure to the correct stop', () => {
    const bag = steps(map, 'bag')
    expect(bag.some(id => ['server', 'provider'].includes(map.nodes[map.edges[id].to].kind))).toBe(false)
    const purchase = steps(map, 'purchase')
    expect(purchase.indexOf('verified')).toBeLessThan(purchase.indexOf('finalize'))
    expect(purchase.at(-1)).toBe('receipt-data')
    expect(steps(map, 'order-pending').at(-1)).toBe('finalize')
  })

  it('keeps provider acceptance, inbox arrival, explicit verification and sign-in distinct', () => {
    const signup = steps(account, 'signup')
    expect(signup.indexOf('accepted')).toBeLessThan(signup.indexOf('delivered'))
    expect(signup.indexOf('open')).toBeLessThan(signup.indexOf('confirm'))
    expect(signup).not.toContain('session')
    expect(steps(account, 'checkout-return')).toEqual(['choose-signin', 'session', 'checkout'])
  })

  it('does not create an account after a readiness failure, verify an expired link, or promise a resend', () => {
    expect(steps(account, 'sender-unavailable')).not.toContain('allow')
    expect(steps(account, 'delivery-unconfirmed').at(-1)).toBe('pending')
    expect(steps(account, 'delivery-unconfirmed')).not.toContain('accepted')
    expect(steps(account, 'expired-link')).not.toContain('verified')
    expect(steps(account, 'request-new-link').at(-1)).toBe('resend-accepted')
    expect(steps(account, 'request-new-link')).not.toContain('delivered')
  })

  it('keeps deferred Apple sign-in out of OAuth and checks the session before restoring checkout', () => {
    const applePlan = steps(social, 'apple-deferred')
    expect(applePlan).toContain('entry-logic')
    expect(applePlan).toContain('return-checkout')
    for (const edge of ['authorize', 'callback', 'save-session']) expect(applePlan).not.toContain(edge)
    expect(steps(social, 'google-unavailable')).not.toContain('authorize')
    const checkout = steps(social, 'google-checkout')
    expect(checkout.indexOf('save-draft')).toBeLessThan(checkout.indexOf('authorize'))
    expect(checkout.indexOf('session-result')).toBeLessThan(checkout.indexOf('return-checkout'))
    const cancel = steps(social, 'google-cancel')
    expect(cancel).not.toContain('save-session')
    expect(cancel.slice(-5)).toEqual(['check-guest', 'forward-auth', 'dispatch', 'api-response', 'guest-result'])
  })

  it('separates published policy reading, unavailable Google and a blocked callback from session creation', () => {
    expect(steps(social, 'google-privacy-disclosure')).toEqual(['read-policy'])
    expect(steps(guide, 'privacy-request').at(-1)).toBe('email-handoff')
    expect(steps(guide, 'read-terms')).not.toContain('email-handoff')
    const release = steps(social, 'google-policy-release')
    expect(release).toEqual(['brand-links', 'entry-logic', 'request-auth', 'forward-auth', 'api-response', 'auth-response'])
    expect(steps(social, 'google-gateway-mismatch')).toEqual(['callback', 'forward-auth'])
    expect(social.edges.callback.to).toBe('web-gateway')
    expect(social.edges['forward-auth'].to).toBe('gateway')
    expect(social.scenarios.find(item => item.id === 'google-gateway-mismatch').failure).toBe('gateway')
  })

  it('models both wallets on the same verified path, with no confirmation on cancellation or stale pricing', () => {
    const apple = steps(wallets, 'apple-pay')
    const google = steps(wallets, 'google-pay')
    expect(apple).toEqual(google)
    expect(apple.indexOf('review-total')).toBeLessThan(apple.indexOf('prepare'))
    expect(apple.indexOf('check-total')).toBeLessThan(apple.indexOf('confirm'))
    expect(apple.indexOf('verified-payment')).toBeLessThan(apple.indexOf('save-order'))
    expect(apple.at(-1)).toBe('open-receipt')
    expect(steps(wallets, 'wallet-cancel')).not.toContain('prepare')
    for (const id of ['wallet-cancel', 'wallet-unavailable', 'wallet-total-changed', 'sandbox-blocked']) {
      expect(steps(wallets, id)).not.toContain('confirm')
      expect(steps(wallets, id)).not.toContain('save-order')
    }
  })

  it('separates signed checkout recovery from Sandbox refund sync and does not charge in either', () => {
    const recovery = steps(wallets, 'signed-recovery')
    expect(recovery).toEqual(['signed-payment-event', 'recover-attempt', 'verify-payment', 'verified-payment', 'save-order'])
    const refund = steps(wallets, 'sandbox-refund')
    expect(refund).toEqual(['signed-refund-event', 'staff-sync', 'read-refund', 'verified-refund', 'financial-result'])
  })
})

describe('observed blueprint incidents', () => {
  it('never reads issue history from an unverified or Railway target', async () => {
    const scope = effectScope()
    const fetchIssues = vi.fn()
    const incidents = scope.run(() => useBlueprintIncidents(map, {
      check: async () => ({ development: { target: { code: 'RAILWAY_DB' }, databaseConnected: true } }),
      fetchIssues,
    }))
    await incidents.refresh()
    expect(fetchIssues).not.toHaveBeenCalled()
    expect(incidents.error.value).toMatch(/unavailable/)
    scope.stop()
  })

  it('clears the open highlight on resolution without losing the case history', async () => {
    const scope = effectScope()
    const issue = { source: 'blueprint:quote', caseNumber: 'INT-FIXTURE', status: 'NEW', occurrenceCount: 2 }
    const update = vi.fn(async () => ({ ...issue, status: 'RESOLVED' }))
    const incidents = scope.run(() => useBlueprintIncidents(map, {
      check: async () => ({ development: { target: { code: 'LOCAL' }, databaseConnected: true } }),
      fetchIssues: async () => ({ issues: [issue] }), update,
    }))
    await incidents.refresh()
    expect(incidents.status.value.api).toBe('open')
    await incidents.resolve(issue.caseNumber)
    expect(update).toHaveBeenCalledWith(issue.caseNumber, { status: 'RESOLVED' })
    expect(incidents.status.value.api).toBe('not-observed')
    expect(incidents.byNode.value.api[0].occurrenceCount).toBe(2)
    scope.stop()
  })
})
