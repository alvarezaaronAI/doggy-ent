import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import { collectBlueprintServices } from '../../../scripts/sync-blueprint-services.mjs'
import { adminNotFoundRoute, adminRoutes } from '../../../src/app/router/admin.routes.js'
import { publicRoutes } from '../../../src/app/router/public.routes.js'
import { blueprintCatalogue as coverage } from '../../../src/domains/admin/blueprint/blueprintCatalogue.js'
import { maps } from '../../../src/domains/admin/blueprint/blueprintMaps.js'
import account from '../../../src/domains/admin/blueprint/data/account-verification.json'
import services from '../../../src/domains/admin/blueprint/data/service-inventory.json'
import storefront from '../../../src/domains/admin/blueprint/data/storefront-to-order.json'

describe('private Blueprint coverage', () => {
  it('maps Admin accounts and the conditional invitation form without inventing a separate route', () => {
    const accounts = coverage.pages.find(page => page.id === 'admin-accounts')
    expect(accounts).toMatchObject({ name: 'Admin accounts', path: '/admin/accounts', group: 'Admin' })
    expect(accounts.maps.map(map => map.id)).toContain('admin-accounts')
    expect(accounts.widgets).toContainEqual(expect.objectContaining({
      region: 'main', mapId: 'admin-accounts', nodeId: 'accounts',
    }))

    const login = coverage.pages.find(page => page.id === 'admin-login')
    expect(login.path).toBe('/admin/login')
    expect(login.maps.map(map => map.id)).toEqual(expect.arrayContaining(['admin-access-reporting', 'admin-accounts']))
    expect(login.widgets).toContainEqual(expect.objectContaining({
      mapId: 'admin-accounts', nodeId: 'invitation-form',
      hiddenByDefault: true, condition: '/admin/login?invite=1',
    }))
  })

  it('includes every named storefront, account and Admin route with its real path', () => {
    const registered = [publicRoutes, [...adminRoutes, adminNotFoundRoute]].flatMap(routes =>
      createRouter({ history: createMemoryHistory(), routes }).getRoutes()
        .filter(route => route.name).map(route => [route.name, route.path]),
    ).sort()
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
    expect(pages.get('checkout').sort()).toEqual([storefront.id, account.id, 'checkout-rules', 'checkout-wallets', 'account-social-sign-in'].sort())
    expect(pages.get('home')).toEqual(['storefront-startup', storefront.id])
    expect(pages.get('campaign-detail')).toEqual(['giving-campaign'])
    expect(pages.get('account-reset-password')).toEqual(['account-recovery'])
    for (const map of maps) for (const path of map.pages) {
      expect(coverage.pages.some(page => page.path === path), path).toBe(true)
    }
  })

  it('validates supported integration references against the released journeys', () => {
    const byId = new Map(coverage.integrations.map(row => [row.id, row]))
    const references = id => byId.get(id).maps.map(map => map.id).sort()
    expect(references('resend')).toEqual([account.id, 'account-recovery', 'admin-email-operations'].sort())
    expect(references('vercel-customer-gateway')).toEqual([account.id, 'account-recovery', 'account-social-sign-in', 'checkout-rules'].sort())
    expect(references('shippo')).toEqual(['admin-shipping', 'checkout-rules'])
    expect(references('better-auth-dashboard')).toEqual(['admin-access-reporting'])
    for (const map of maps) for (const id of map.integrations || []) expect(byId.has(id), id).toBe(true)
    for (const { files } of coverage.integrations) for (const file of files) {
      expect(existsSync(resolve(process.cwd(), '..', file)), file).toBe(true)
    }
  })
})
