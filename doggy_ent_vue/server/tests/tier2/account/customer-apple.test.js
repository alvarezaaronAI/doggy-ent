import { afterEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { once } from 'node:events'
import { appleInternal, appleShop, getAppleConfig, recentAppleSession } from '../../../src/domains/auth/utils/customerApple.js'
import { createCustomerAuthIngress } from '../../../src/app/middleware/auth/customerAuthIngress.js'
import { createAppleRoutes } from '../../../src/domains/auth/routes/customerApple.routes.js'

const customer = { id: 'one', role: 'CUSTOMER', status: 'ACTIVE', emailVerified: true }
const current = { session: { createdAt: new Date() }, user: customer }

afterEach(() => vi.unstubAllEnvs())

describe('optional Apple account connection', () => {
  it('requires explicit configuration on the official shop and a fresh verified customer when connecting', () => {
    const env = { NODE_ENV: 'production', APPLE_SERVICES_ID: 'test.example', APPLE_CLIENT_SECRET: 'fixture' }
    expect(getAppleConfig(env, [appleShop])).toBeNull()
    const enabled = { ...env, CUSTOMER_APPLE_ENABLED: 'true' }
    expect(getAppleConfig(enabled, ['https://other.example'])).toBeNull()
    expect(getAppleConfig({ ...enabled, APPLE_CLIENT_SECRET: '' }, [appleShop])).toBeNull()
    expect(getAppleConfig(enabled, [appleShop])).toMatchObject({ disableSignUp: true, disableImplicitSignUp: true })
    for (const changes of [{role:'ADMIN'}, {status:'INACTIVE'}, {emailVerified:false}]) {
      expect(recentAppleSession({ ...current, user: { ...customer, ...changes } })).toBe(false)
    }
    expect(recentAppleSession(current, current.session.createdAt.getTime() + 300000)).toBe(false)
    expect(recentAppleSession(current)).toBe(true)
  })

  it('rejects outside traffic, old sessions, spoofed headers, repeat fields and profile injection', async () => {
    vi.stubEnv('BETTER_AUTH_URL','https://api.example.test')
    const handler = vi.fn(async req => {
      if (req.method === 'POST') {
        const body = await req.json()
        expect(body.provider).toBe('apple')
        expect(body.callbackURL).toBe(appleShop + '/account/profile?apple=connected')
        expect(body.idToken).toBeUndefined()
        return Response.json({ok:true})
      }
      const params = new URL(req.url).searchParams
      expect([...params.keys()]).toEqual(['state','code'])
      return new Response(null, {status:302,headers:{location:appleShop+'/account/profile?apple=connected'}})
    })
    const auth = { handler, api: {getSession:vi.fn().mockResolvedValue(null)} }
    const app = express()
    app.use('/api/customer-auth', createCustomerAuthIngress(async proof => proof === 'fixture', null, {}), createAppleRoutes(auth))
    app.use((req,res) => res.json({ internal: Boolean(req.headers[appleInternal]) }))
    const server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const send = (path, proof = 'fixture', form) => fetch('http://127.0.0.1:' + server.address().port + '/api/customer-auth' + path, {
      method:'POST', redirect:'manual', headers:{
        'x-shop-apple-origin':appleShop, 'x-shop-auth-client-ip':'192.0.2.10',
        'x-shop-auth-country-proof':proof, [appleInternal]:'link', origin:appleShop,
        'content-type':form ? 'application/x-www-form-urlencoded' : 'application/json',
      }, body:form || JSON.stringify({ provider:'google', callbackURL:'https://other.example', idToken:'unused' }),
    })
    try {
      expect(await (await send('/link-social')).json()).toEqual({internal:false})
      expect((await send('/apple/link','other')).status).toBe(404)
      expect((await send('/apple/link')).status).toBe(403)
      auth.api.getSession.mockResolvedValue({ ...current, session:{createdAt:new Date(0)} })
      expect((await send('/apple/link')).status).toBe(403)
      auth.api.getSession.mockResolvedValue(current)
      expect((await send('/apple/link')).status).toBe(200)
      for (const form of ['code=x&state=1&state=2','error=cancelled','user=unused','code=x&state=1&error=cancelled']) {
        const failure = await send('/callback/apple','fixture',form)
        expect(failure.headers.get('location')).toBe(appleShop + '/account/sign-in?apple=not-completed')
      }
      expect(handler).toHaveBeenCalledTimes(1)
      const finish = await send('/callback/apple','fixture','code=x&state=1&user=outside&id_token=outside')
      expect(finish.headers.get('location')).toBe(appleShop + '/account/profile?apple=connected')
      expect(handler).toHaveBeenCalledTimes(2)
    } finally {
      server.close()
    }
  })
})
