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

  it('gives each routed page a layout with real Vue files and exact graph links', () => {
    const byMap = new Map(maps.map(map => [map.id, map]))
    for (const page of coverage.pages) {
      expect(page.widgets.some(widget => widget.region === 'main'), page.id).toBe(true)
      expect(new Set(page.widgets.map(widget => widget.id)).size).toBe(page.widgets.length)
      for (const widget of page.widgets) {
        expect(widget.title && widget.description, page.id).toBeTruthy()
        expect(['header', 'navigation', 'main', 'aside', 'footer', 'overlay']).toContain(widget.region)
        expect(widget.file).toMatch(/^client\/src\/.+[.]vue$/)
        expect(existsSync(resolve(process.cwd(), '..', widget.file)), widget.file).toBe(true)
        if (widget.mapId) {
          const node = byMap.get(widget.mapId)?.nodes[widget.nodeId]
          expect(node).toMatchObject({ file: widget.file, kind: 'vue' })
        }
      }
    }
  })

  it('preserves Checkout form order and shares the account form and its map', () => {
    const checkout = coverage.pages.find(page => page.id === 'checkout')
    const accountPage = coverage.pages.find(page => page.id === 'account-sign-in')
    expect(checkout.widgets.filter(widget => widget.region === 'main').map(widget => widget.title)).toEqual([
      'Contact & sign-in', 'Shipping address', 'Delivery method', 'Payment', 'Place order',
    ])
    expect(checkout.sidebar).toBe('summary')
    expect(checkout.widgets.find(widget => widget.title === 'Order summary & promo')).toMatchObject({
      region: 'aside', mapId: 'checkout-rules', nodeId: 'summary',
    })
    const shared = checkout.widgets.find(widget => widget.title === 'Shared account form')
    expect(shared).toMatchObject({ region: 'overlay', mapId: 'account-social-sign-in', nodeId: 'entry' })
    expect(accountPage.widgets.find(widget => widget.title === shared.title)).toMatchObject({
      file: shared.file, mapId: shared.mapId, nodeId: shared.nodeId, region: 'main',
    })
  })

  it('keeps the staff navigation separate from an order detail sidebar', () => {
    const page = coverage.pages.find(entry => entry.id === 'admin-order-detail')
    expect(page.widgets.find(widget => widget.title === 'Admin navigation')?.region).toBe('navigation')
    expect(page.widgets.find(widget => widget.title === 'Order summary')?.region).toBe('aside')
    expect(page.widgets.find(widget => widget.title === 'Stripe payment & refunds')?.region).toBe('main')
  })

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

  it('distinguishes configurable Home sections from the initial storefront layout', () => {
    const home = coverage.pages.find(page => page.id === 'home')
    expect(home.widgets.filter(widget => widget.hiddenByDefault).map(widget => widget.title)).toEqual([
      'Brand promises', 'Shopping help',
    ])
    expect(home.widgets.filter(widget => widget.region === 'main' && !widget.hiddenByDefault).slice(0, 4).map(widget => widget.title)).toEqual([
      'Hero', 'Featured treat', 'Treat collection', 'Product cards',
    ])
  })

  it('links mapped routes to the correct Blueprint without treating coverage as health', () => {
    const pages = new Map(coverage.pages.map(page => [page.id, page.maps.map(map => map.id)]))
    expect(pages.get('account-verify-email')).toEqual([account.id])
    expect(pages.get('checkout')).toEqual(expect.arrayContaining([storefront.id, account.id, 'checkout-rules']))
    expect(pages.get('home')).toEqual(['storefront-startup', storefront.id])
    expect(pages.get('campaign-detail')).toEqual(['giving-campaign'])
    expect(pages.get('account-reset-password')).toEqual(['account-recovery'])
    expect(pages.get('admin-not-found')).toEqual(['admin-blueprint-workspace'])
    expect(pages.get('not-found')).toEqual(['storefront-guide'])
    for (const map of maps) for (const path of map.pages) {
      expect(coverage.pages.some(page => page.path === path), path).toBe(true)
    }
    for (const map of maps) for (const id of map.pageIds || []) {
      expect(coverage.pages.some(page => page.id === id && map.pages.includes(page.path)), id).toBe(true)
    }
  })

  it('requires every route, service and integration to have a playable map', () => {
    const playable = new Set(maps.filter(map => map.scenarios.length > 0).map(map => map.id))
    expect(playable.size).toBe(maps.length)
    for (const [category, entries] of Object.entries(coverage)) {
      expect(entries.filter(entry => !entry.maps.some(map => playable.has(map.id))).map(entry => entry.id), category).toEqual([])
    }
  })

  it('validates supported integration references', () => {
    const byId = new Map(coverage.integrations.map(row => [row.id, row]))
    expect(byId.get('resend').maps.map(map => map.id)).toContain(account.id)
    expect(byId.get('vercel-customer-gateway').maps.map(map => map.id)).toContain(account.id)
    expect(byId.get('shippo').maps.map(map => map.id)).toContain('admin-shipping')
    for (const map of maps) for (const id of map.integrations ?? []) expect(byId.has(id), id).toBe(true)
    for (const { files } of coverage.integrations) for (const file of files) {
      expect(existsSync(resolve(process.cwd(), '..', file)), file).toBe(true)
    }
  })

  it('links social sign-in and wallet journeys to the real pages and separate integrations', () => {
    const pageMaps = id => coverage.pages.find(page => page.id === id).maps.map(map => map.id)
    const integrationMaps = id => coverage.integrations.find(row => row.id === id).maps.map(map => map.id)
    for (const page of ['account-sign-in', 'account-create', 'account-dashboard', 'checkout']) {
      expect(pageMaps(page)).toContain('account-social-sign-in')
    }
    for (const page of ['checkout', 'order-success', 'admin-website', 'admin-order-detail']) {
      expect(pageMaps(page)).toContain('checkout-wallets')
    }
    expect(integrationMaps('google-oauth')).toEqual(['account-social-sign-in'])
    expect(integrationMaps('vercel-customer-gateway')).toContain('account-social-sign-in')
    for (const page of ['policy-privacy', 'policy-terms']) {
      expect(pageMaps(page)).toEqual(expect.arrayContaining(['account-social-sign-in', 'storefront-guide']))
    }
    expect(integrationMaps('better-auth')).toContain('account-social-sign-in')
    expect(integrationMaps('stripe')).toContain('checkout-wallets')
    expect(integrationMaps('stripe')).not.toContain('account-social-sign-in')
  })
})
