import { createHash, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { request as httpRequest } from 'node:http'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  contentStudioItem: { findMany: vi.fn(), findUnique: vi.fn(), aggregate: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  contentStudioImage: { findUnique: vi.fn(), update: vi.fn() },
  contentStudioInvite: { findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
  mediaAsset: { findUnique: vi.fn() },
  $transaction: vi.fn(),
}))
const getSession = vi.hoisted(() => vi.fn())
vi.mock('../../../src/db/prisma.js', () => ({ prisma: db }))
vi.mock('../../../src/domains/auth/services/adminAuth.service.js', () => ({
  adminAuth: { api: { getSession } },
}))
vi.mock('node:fs', async importOriginal => {
  const fs = await importOriginal()
  return {
    ...fs,
    readFileSync(file, ...args) {
      if (file instanceof URL && file.pathname.endsWith('/contentStudio/slots.json')) {
        return '{"home.hero.desktop":"image","home.title":"text"}'
      }
      return fs.readFileSync(file, ...args)
    },
  }
})

const ADMIN = '/api/admin/content-studio'
const PARTNER = '/api/content-studio'
const HERO = 'home.hero.desktop'
const TITLE = 'home.title'
const secret = 'content-studio-fixture-gateway-not-for-deployment'
const gateway = { 'x-shop-admin-gateway': secret }
const staff = { ...gateway, Cookie: 'fixture=admin' }
const tokenHash = token => createHash('sha256').update(token).digest()
const partner = token => ({ ...gateway, 'x-content-invite': token })
let server, origin, invite, token

beforeAll(async () => {
  vi.stubEnv('ADMIN_GATEWAY_REQUIRED', 'true')
  vi.stubEnv('ADMIN_GATEWAY_SECRET', secret)
  const { default: app } = await import('../../../src/app.js')
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  origin = `http://127.0.0.1:${server.address().port}`
})

afterAll(async () => {
  if (server) await new Promise(resolve => server.close(resolve))
  vi.unstubAllEnvs()
})

beforeEach(() => {
  vi.resetAllMocks()
  token = randomBytes(32).toString('base64url')
  invite = { tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + 60_000) }
  getSession.mockImplementation(async ({ headers }) => headers.get('cookie') === 'fixture=admin'
    ? { user: { id: 'fixture-admin', role: 'ADMIN', status: 'ACTIVE' } } : null)
  db.contentStudioInvite.findUnique.mockImplementation(async () => invite)
  db.contentStudioInvite.upsert.mockImplementation(async ({ update }) => {
    invite = update
    return { expiresAt: invite.expiresAt }
  })
  db.contentStudioInvite.deleteMany.mockImplementation(async () => { invite = null })
  db.contentStudioItem.findMany.mockResolvedValue([])
  db.contentStudioItem.findUnique.mockResolvedValue(null)
  db.contentStudioItem.aggregate.mockResolvedValue({ _sum: { byteSize: 0 } })
  db.contentStudioItem.updateMany.mockResolvedValue({ count: 1 })
  db.$transaction.mockImplementation(operation => operation(db))
})

function request(path, { method = 'GET', headers = staff, json, body, type } = {}) {
  return fetch(origin + path, {
    method,
    headers: { ...headers, ...(json !== undefined || type ? { 'Content-Type': type || 'application/json' } : {}) },
    body: json === undefined ? body : JSON.stringify(json),
  })
}

async function expectStatus(response, status) {
  expect(response.status).toBe(status)
  expect(response.headers.get('cache-control')).toContain('no-store')
  return response
}

describe('private Content Studio HTTP contract', () => {
  it('gates both surfaces before loading bytes, looking up drafts, or parsing JSON', async () => {
    await expectStatus(await request(ADMIN, { headers: partner(token) }), 401)
    await expectStatus(await request(PARTNER, { headers: { 'x-content-invite': token } }), 403)
    await expectStatus(await request(PARTNER, { headers: staff }), 401)
    await expectStatus(await request(`${PARTNER}/${TITLE}?revision=0`, {
      method: 'PUT', headers: gateway, type: 'application/json', body: '{',
    }), 401)
    await expectStatus(await request(`${ADMIN}/${TITLE}?revision=0`, {
      method: 'PUT', headers: gateway, type: 'application/json', body: '{',
    }), 401)
    expect(db.contentStudioInvite.findUnique).not.toHaveBeenCalled()
    expect(db.contentStudioItem.findUnique).not.toHaveBeenCalled()
    expect(db.contentStudioImage.findUnique).not.toHaveBeenCalled()
  })

  it('issues a hash-only seven-day singleton invite, rotates it and revokes it', async () => {
    const issued = await expectStatus(await request(`${ADMIN}/invite`, { method: 'POST' }), 200)
    const { token: replacement, expiresAt } = await issued.json()
    expect(issued.headers.has('etag')).toBe(false)
    expect(replacement).toHaveLength(43)
    expect(Buffer.from(replacement, 'base64url')).toHaveLength(32)
    expect(new Date(expiresAt).getTime()).toBeCloseTo(Date.now() + 7 * 86_400_000, -3)
    const { create, update } = db.contentStudioInvite.upsert.mock.calls[0][0]
    expect(create).toEqual({ id: 1, tokenHash: tokenHash(replacement), expiresAt: new Date(expiresAt) })
    expect(update).toEqual({ tokenHash: tokenHash(replacement), expiresAt: new Date(expiresAt) })
    await expectStatus(await request(PARTNER, { headers: partner(token) }), 401)
    const admitted = await expectStatus(await request(PARTNER, { headers: partner(replacement) }), 200)
    expect(await admitted.json()).toEqual({ items: [], inviteExpiresAt: expiresAt })
    for (const path of ['/invite', `/${TITLE}/review`]) {
      await expectStatus(await request(PARTNER + path, { method: 'POST', headers: partner(replacement) }), 404)
    }
    await expectStatus(await request(`${ADMIN}/invite`, { method: 'DELETE' }), 200)
    await expectStatus(await request(PARTNER, { headers: partner(replacement) }), 401)
    expect(await (await request(ADMIN)).json()).toEqual({ items: [], inviteExpiresAt: null })
  })

  it('rejects expired, duplicated and non-header invite credentials', async () => {
    await expectStatus(await request(PARTNER, { headers: { ...gateway, Authorization: `Bearer ${token}` } }), 401)
    const status = await new Promise((resolve, reject) => {
      const req = httpRequest(origin + PARTNER, { headers: [
        'Host', new URL(origin).host, 'x-shop-admin-gateway', secret, 'x-content-invite', token, 'X-Content-Invite', token,
      ] }, res => { res.resume(); resolve(res.statusCode) })
      req.on('error', reject)
      req.end()
    })
    expect(status).toBe(401)
    expect(db.contentStudioInvite.findUnique).not.toHaveBeenCalled()
    invite.expiresAt = new Date(Date.now() - 1000)
    await expectStatus(await request(PARTNER, { headers: partner(token) }), 401)
    expect(await (await request(ADMIN)).json()).toEqual({ items: [], inviteExpiresAt: null })
  })

  it('rejects invalid slots, revisions, unsupported types and blank text', async () => {
    for (const [id, query, status] of [['not.allowed', 'revision=0', 404], [TITLE, 'revision=00', 400],
      [TITLE, 'revision=0&revision=0', 400], [TITLE, 'revision=1e0', 400], [TITLE, '', 400]]) {
      await expectStatus(await request(`${ADMIN}/${id}?${query}`, { method: 'PUT', json: { text: 'Draft' } }), status)
    }
    expect(db.contentStudioItem.findUnique).not.toHaveBeenCalled()
    await expectStatus(await request(`${ADMIN}/${HERO}?revision=0`, { method: 'PUT', json: { text: 'Wrong type' } }), 415)
    for (const text of ['', ' \t\n ', 'a'.repeat(8001)]) {
      await expectStatus(await request(`${ADMIN}/${TITLE}?revision=0`, { method: 'PUT', json: { text } }), 400)
    }
    expect(db.$transaction).not.toHaveBeenCalled()
    await expectStatus(await request(`${PARTNER}/${TITLE}?revision=0`, {
      method: 'PUT', headers: partner(token), json: { text: '  Literal <content>  ' },
    }), 200)
    expect(db.contentStudioItem.create.mock.calls[0][0].data).toEqual({
      id: TITLE, kind: 'text', text: '  Literal <content>  ', width: null, height: null, byteSize: 0, status: 'submitted', feedback: '',
    })
  })

  it('makes all writes and reviews revision-sensitive and blocks partner edits to approval', async () => {
    db.contentStudioItem.findUnique.mockResolvedValue({ kind: 'text', revision: 2, status: 'approved', byteSize: 0 })
    const put = (revision, headers) => request(`${ADMIN}/${TITLE}?revision=${revision}`, { method: 'PUT', headers, json: { text: 'Updated' } })
    await expectStatus(await put(0, staff), 409)
    await expectStatus(await request(`${PARTNER}/${TITLE}?revision=2`, {
      method: 'PUT', headers: partner(token), json: { text: 'Updated' },
    }), 403)
    expect(db.$transaction).not.toHaveBeenCalled()
    await expectStatus(await put(2, staff), 200)
    expect(db.contentStudioItem.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { id: TITLE, kind: 'text', revision: 2 },
      data: expect.objectContaining({ status: 'submitted', feedback: '', revision: { increment: 1 } }),
    }))
    const review = revision => request(`${ADMIN}/${TITLE}/review`, {
      method: 'POST', json: { revision, status: 'changes', feedback: 'Try again.' },
    })
    await expectStatus(await review(3), 200)
    expect(db.contentStudioItem.updateMany).toHaveBeenLastCalledWith({
      where: { id: TITLE, kind: 'text', revision: 3 },
      data: { status: 'changes', feedback: 'Try again.', revision: { increment: 1 } },
    })
    db.contentStudioItem.updateMany.mockResolvedValueOnce({ count: 0 })
    await expectStatus(await review(3), 409)
  })

  it('rechecks partner access and revision inside writes and handles concurrent creation', async () => {
    const put = () => request(`${PARTNER}/${TITLE}?revision=0`, { method: 'PUT', headers: partner(token), json: { text: 'Draft' } })
    db.$transaction.mockImplementationOnce(operation => {
      invite = null
      return operation(db)
    })
    await expectStatus(await put(), 401)
    expect(db.contentStudioItem.create).not.toHaveBeenCalled()
    invite = { tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + 60_000) }
    db.$transaction.mockRejectedValueOnce({ code: 'P2034' })
    db.contentStudioItem.create.mockRejectedValueOnce({ code: 'P2002' })
    await expectStatus(await put(), 409)
    expect(db.$transaction).toHaveBeenCalledTimes(3)
  })

  it('returns only selected metadata and keeps versioned previews private and exact', async () => {
    const item = {
      id: HERO, kind: 'image', text: '', width: 8, height: 6, revision: 3,
      status: 'submitted', feedback: '', updatedAt: new Date().toISOString(),
    }
    db.contentStudioItem.findMany.mockResolvedValue([item])
    db.contentStudioItem.findUnique.mockResolvedValue({ revision: 3 })
    const bytes = Buffer.from('private WebP fixture')
    db.contentStudioImage.findUnique.mockResolvedValue({ bytes: new Uint8Array(bytes) })
    const collection = await expectStatus(await request(ADMIN), 200)
    expect(await collection.json()).toEqual({ items: [item], inviteExpiresAt: invite.expiresAt.toISOString() })
    expect(Object.keys(db.contentStudioItem.findMany.mock.calls[0][0].select).sort()).toEqual(Object.keys(item).sort())
    await expectStatus(await request(`${PARTNER}/${HERO}/image?revision=2`, { headers: partner(token) }), 409)
    expect(db.contentStudioImage.findUnique).not.toHaveBeenCalled()
    for (const [base, query, headers] of [[PARTNER, '?revision=3', partner(token)], [ADMIN, '', staff]]) {
      const image = await expectStatus(await request(`${base}/${HERO}/image${query}`, { headers }), 200)
      expect(image.headers.get('content-type')).toBe('image/webp')
      expect(image.headers.get('x-content-type-options')).toBe('nosniff')
      expect(image.headers.has('etag')).toBe(false)
      expect(Buffer.from(await image.arrayBuffer())).toEqual(bytes)
    }
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'RepeatableRead' })
    await expectStatus(await request(`${PARTNER}/${TITLE}/image`, { headers: partner(token) }), 404)
    expect((await request(`/api/media/${HERO}`, { headers: {} })).status).toBe(404)
    expect(db.mediaAsset.findUnique).not.toHaveBeenCalled()
  })

  it('normalizes raster uploads, strips metadata and enforces request and storage caps', async () => {
    const source = await sharp({ create: { width: 9, height: 6, channels: 3, background: 'red' } })
      .withMetadata({ orientation: 6 }).jpeg().toBuffer()
    const put = (body, type = 'image/jpeg') => request(`${ADMIN}/${HERO}?revision=0`, { method: 'PUT', body, type })
    await expectStatus(await put(Buffer.alloc(3 * 1024 * 1024 + 1)), 413)
    await expectStatus(await put(source, 'image/png'), 400)
    expect(db.$transaction).not.toHaveBeenCalled()
    await expectStatus(await put(source), 200)
    const { data } = db.contentStudioItem.create.mock.calls[0][0]
    const { format, width, height, exif } = await sharp(data.image.create.bytes).metadata()
    expect({ format, width, height, exif }).toEqual({ format: 'webp', width: 6, height: 9, exif: undefined })
    expect(data).toMatchObject({ width, height, kind: 'image', byteSize: data.image.create.bytes.length })
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' })
    db.contentStudioItem.aggregate.mockResolvedValueOnce({ _sum: { byteSize: 64 * 1024 * 1024 } })
    await expectStatus(await put(source), 413)
    expect(db.contentStudioItem.create).toHaveBeenCalledOnce()
    db.contentStudioItem.findUnique.mockResolvedValueOnce({ kind: 'image', revision: 1, status: 'changes', byteSize: data.byteSize })
      .mockResolvedValueOnce({ kind: 'image', revision: 1, status: 'changes', byteSize: data.byteSize })
    db.contentStudioItem.aggregate.mockResolvedValueOnce({ _sum: { byteSize: 64 * 1024 * 1024 } })
    await expectStatus(await request(`${PARTNER}/${HERO}?revision=1`, { method: 'PUT', headers: partner(token), body: source, type: 'image/jpeg' }), 200)
    expect(db.contentStudioItem.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: HERO, kind: 'image', revision: 1, status: { not: 'approved' } },
    }))
    expect(db.contentStudioImage.update).toHaveBeenCalledWith({
      where: { itemId: HERO }, data: { bytes: data.image.create.bytes }, select: { itemId: true },
    })
  })

  it('keeps revocation available when the invite creation budget is exhausted', async () => {
    const headers = { ...staff, 'X-Forwarded-For': '192.0.2.29' }
    const issue = () => request(ADMIN + '/invite', { method: 'POST', headers })
    for (let index = 0; index < 20; index++) await expectStatus(await issue(), 200)
    await expectStatus(await issue(), 429)
    await expectStatus(await request(ADMIN + '/invite', { method: 'DELETE', headers }), 200)
    expect(invite).toBeNull()
  })

  it('rate-limits repeated uploads before parsing their bodies', async () => {
    const put = () => request(`${ADMIN}/${HERO}?revision=0`, {
      method: 'PUT', headers: { ...staff, 'X-Forwarded-For': '192.0.2.21' },
      type: 'image/png', body: Buffer.from('invalid image'),
    })
    for (let index = 0; index < 20; index++) await expectStatus(await put(), 400)
    await expectStatus(await put(), 429)
    expect(db.$transaction).not.toHaveBeenCalled()
  })
})
