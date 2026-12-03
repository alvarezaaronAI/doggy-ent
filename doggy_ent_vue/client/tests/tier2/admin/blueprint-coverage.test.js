import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import { collectBlueprintServices } from '../../../scripts/sync-blueprint-services.mjs'
import { adminRoutes } from '../../../src/app/router/admin.routes.js'
import { publicRoutes } from '../../../src/app/router/public.routes.js'
import { createBlueprintCoverage } from '../../../src/domains/admin/blueprint/blueprintCoverage'
import account from '../../../src/domains/admin/blueprint/data/account-verification.json'
import services from '../../../src/domains/admin/blueprint/data/service-inventory.json'
import storefront from '../../../src/domains/admin/blueprint/data/storefront-to-order.json'

const maps = [storefront, account]
const coverage = createBlueprintCoverage({ publicRoutes, adminRoutes, services, maps })

describe('private Blueprint coverage', () => {
  it('includes every named storefront, account and Admin route with its real path', () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [...publicRoutes, ...adminRoutes] })
    const registered = router.getRoutes().filter(route => route.name).map(route => [route.name, route.path]).sort()
    expect(coverage.pages.map(page => [page.id, page.path]).sort()).toEqual(registered)
    expect(new Set(coverage.pages.map(page => page.id)).size).toBe(coverage.pages.length)
    expect(coverage.pages).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'not-found' }), expect.objectContaining({ id: 'admin-system-blueprint' }),
    ]))
  })

  it('detects any new, deleted, or moved service module', () => {
    expect(services).toEqual(collectBlueprintServices())
    expect(services.some(file => file.startsWith('client/'))).toBe(true)
    expect(services.some(file => file.startsWith('server/src/shared/'))).toBe(true)
    expect(coverage.services).toHaveLength(services.length)
  })

  it('links mapped routes to the correct Blueprint without treating coverage as health', () => {
    const pages = new Map(coverage.pages.map(page => [page.id, page.maps.map(map => map.id)]))
    expect(pages.get('account-verify-email')).toEqual([account.id])
    expect(pages.get('checkout')).toEqual([storefront.id, account.id])
    expect(pages.get('account-reset-password')).toEqual([])
    for (const map of maps) for (const path of map.pages) {
      expect(coverage.pages.some(page => page.path === path), path).toBe(true)
    }
  })

  it('validates supported integration references and keeps unwritten maps explicitly unmapped', () => {
    const byId = new Map(coverage.integrations.map(row => [row.id, row]))
    expect(byId.get('resend').maps.map(map => map.id)).toEqual([account.id])
    expect(byId.get('vercel-customer-gateway').maps.map(map => map.id)).toEqual([account.id])
    expect(byId.get('shippo').maps).toEqual([])
    expect(byId.get('better-auth-dashboard').maps).toEqual([])
    for (const map of maps) for (const id of map.integrations) expect(byId.has(id), id).toBe(true)
    for (const { files } of coverage.integrations) for (const file of files) {
      expect(existsSync(resolve(process.cwd(), '..', file)), file).toBe(true)
    }
  })
})
