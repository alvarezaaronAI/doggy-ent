import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import { publicRoutes } from '../../../src/app/router/public.routes.js'
import { pages } from '../../../src/domains/admin/contentStudio/catalog.js'
import { countItems, findTasks, forDevice, handoff, isEssential } from '../../../src/domains/admin/contentStudio/studioModel.js'
import { sampleImage, useStudioImages } from '../../../src/domains/admin/contentStudio/studioImages.js'
import { studioApi } from '../../../src/domains/admin/contentStudio/studio.api.js'
import { fetchApi } from '../../../src/shared/api/http.js'

vi.mock('../../../src/shared/api/http.js', async original => ({ ...await original(), fetchApi: vi.fn() }))
const items = pages.flatMap(page => page.items)
const stub = (item, status) => ({ ...item, revision: 8, status, text: 'Approved replacement' })
const [desktop, mobile, title] = items

describe('Content Studio inventory and handoff', () => {
  it('covers the shop routes and keeps stable, server-accepted slots', () => {
    const router = createRouter({ routes: publicRoutes, history: createMemoryHistory() })
    for (const route of router.getRoutes().filter(r => r.name)) {
      expect(pages.some(page => page.path === route.path || router.resolve(page.path).name === route.name), route.path).toBe(true)
    }
    const manifest = JSON.parse(readFileSync(resolve('../server/src/domains/contentStudio/slots.json'), 'utf8'))
    expect(Object.keys(manifest)).toHaveLength(items.length)
    for (const item of items) {
      expect(manifest[item.id]).toBe(item.kind)
      expect(item.title && item.section && item.hint).toBeTruthy()
      expect(typeof item.sample).toBe('string')
      if (item.kind !== 'image') continue
      expect(sampleImage(item), item.id).toBeTruthy()
      expect(['both', 'desktop', 'mobile']).toContain(item.device)
      for (const px of [item.width, item.height]) expect(Number.isInteger(px) && px > 0 && px <= 2400).toBe(true)
    }
  })
  it('distinguishes priority artwork and separate desktop and mobile versions', () => {
    expect(forDevice(desktop, 'mobile')).toBe(false)
    expect(forDevice(mobile, 'mobile')).toBe(true)
    expect(forDevice(title, 'mobile')).toBe(true)
    expect(items.filter(isEssential).map(item => item.id)).toEqual(expect.arrayContaining([
      'identity.mark', 'identity.email-logo', 'identity.wordmark', 'identity.favicon',
      'product-beef.cover', 'product-lamb.cover', 'product-chicken.cover',
    ]))
    expect(findTasks(items, {}, 'needed', 'brand marks')).toHaveLength(5)
  })
  it('loads shared artwork only where shown, releases stale images and ignores late downloads', async () => {
    const scope = effectScope()
    const page = shallowRef(pages.find(row => row.id === 'home'))
    const logo = 'identity.mark'
    const cover = 'product-beef.cover'
    const ids = [logo, cover, desktop.id, 'identity.favicon']
    const records = shallowRef(Object.fromEntries(ids.map(id => [id, { id, revision: 1 }])))
    let finish
    const delayed = new Promise(resolve => { finish = resolve })
    const image = vi.fn(async row => row.id === desktop.id ? delayed : new Blob([row.id]))
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    try {
      const { images } = scope.run(() => useStudioImages(page, records, { image }))
      await nextTick()
      expect(Object.keys(images.value).sort()).toEqual([logo, cover])
      const first = images.value[logo]
      records.value = { ...records.value, [title.id]: stub(title, 'submitted') }
      await nextTick()
      expect(image).toHaveBeenCalledTimes(3)
      page.value = pages.find(row => row.id === 'identity')
      await nextTick()
      finish(new Blob(['stale']))
      await delayed
      await nextTick()
      expect(images.value[logo]).toBe(first)
      expect(Object.keys(images.value).sort()).toEqual(['identity.favicon', logo])
      expect(revoke).toHaveBeenCalledTimes(1)
      scope.stop()
      expect(revoke).toHaveBeenCalledWith(first)
      expect(images.value).toEqual({})
    } finally {
      scope.stop()
      revoke.mockRestore()
    }
  })
  it('never exports untouched, rejected or unapproved variants', () => {
    const entries = { [desktop.id]: stub(desktop, 'approved'), [mobile.id]: stub(mobile, 'changes'), [title.id]: stub(title, 'submitted') }
    expect(countItems(items, entries)).toEqual({ approved: 1, submitted: 1, changes: 1, needed: items.length - 3 })
    expect(handoff(pages, entries)).toEqual([expect.objectContaining({ id: desktop.id, file: desktop.id + '.webp' })])
    entries[title.id].status = 'approved'
    expect(handoff(pages, entries)[1]).toMatchObject({ id: title.id, text: 'Approved replacement' })
    expect(handoff(pages, {})).toEqual([])
  })
  it('keeps partner credentials out of URLs and does not expose staff actions', async () => {
    const api = studioApi('fixture')
    expect(api.review || api.invite || api.revoke).toBeUndefined()
    fetchApi.mockResolvedValueOnce(Response.json({ items: [] }))
    await api.list()
    expect(fetchApi).toHaveBeenCalledWith('/api/content-studio', expect.objectContaining({
      cache: 'no-store', redirect: 'error', headers: { 'x-content-invite': 'fixture' },
    }))
    fetchApi.mockResolvedValueOnce(new Response('<html>blocked</html>', { status: 502 }))
    await expect(api.list()).rejects.toThrow('unavailable')
    fetchApi.mockResolvedValueOnce(Response.json({}, { status: 409 }))
    await expect(api.submit(title, 1, 'Test')).rejects.toThrow('Refresh')
  })
})
