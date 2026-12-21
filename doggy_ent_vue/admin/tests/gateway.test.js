import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createGatewayPlan, getGatewayConfig, isAllowedApiRequest } from '../runtime/gateway.js'
import proxy from '../proxy.js'

const env = { ADMIN_API_ORIGIN: 'https://api.example.test', ADMIN_GATEWAY_SECRET: 'synthetic-gateway-material-for-tests-only' }
const original = { ...process.env }
test('partner invitations and staff sessions never cross studio boundaries', () => {
  const base = '/api/content-studio'
  const staff = '/api/admin/content-studio'
  const headers = { cookie: 'doggy-admin.session_token=staff', 'x-content-invite': 'fixture' }
  const sent = path => createGatewayPlan(new Request('https://admin.example.test' + path, { headers }), env).headers
  assert.equal(sent(base).get('cookie'), null)
  assert.equal(sent(base).get('x-content-invite'), 'fixture')
  assert.equal(sent(staff).get('x-content-invite'), null)
  assert.equal(sent(staff).get('cookie'), headers.cookie)
  assert.equal(sent('/api/admin/orders').get('x-content-invite'), null)
  for (const path of [base, staff]) {
    assert.equal(isAllowedApiRequest(path + '/home.hero.desktop/image', 'GET'), true)
    assert.equal(isAllowedApiRequest(path + '/home.hero.desktop', 'PUT'), true)
    assert.equal(isAllowedApiRequest(path + '/home.hero.desktop', 'DELETE'), false)
    assert.equal(isAllowedApiRequest(path + '/home.title/review', 'POST'), path === staff)
    assert.equal(isAllowedApiRequest(path + '/invite', 'POST'), path === staff)
    assert.equal(isAllowedApiRequest(path + '/invite', 'DELETE'), path === staff)
    assert.equal(isAllowedApiRequest(path + '/publish', 'POST'), false)
  }
})
afterEach(() => {
  for (const key of ['ADMIN_API_ORIGIN', 'ADMIN_GATEWAY_SECRET']) {
    if (original[key] === undefined) delete process.env[key]
    else process.env[key] = original[key]
  }
})

test('gateway configuration is strict, bounded and never echoes bad values', () => {
  assert.equal(getGatewayConfig(env).origin, env.ADMIN_API_ORIGIN)
  for (const value of ['', 'http://api.example.test', 'https://localhost', 'https://name:private@api.example.test', 'https://api.example.test/path', 'https://api.example.test/?x=1']) {
    assert.throws(() => getGatewayConfig({ ...env, ADMIN_API_ORIGIN: value }), { message: 'Admin gateway is not configured.' })
  }
  for (const secret of ['', 'short', 's'.repeat(1025), ` ${'s'.repeat(40)}`]) assert.throws(() => getGatewayConfig({ ...env, ADMIN_GATEWAY_SECRET: secret }))
})

test('only reviewed admin API families and required read-only preview APIs are forwarded', () => {
  assert.ok(isAllowedApiRequest('/api/admin/payments/environment', 'GET'))
  assert.ok(isAllowedApiRequest('/api/admin/payments/environment', 'HEAD'))
  assert.ok(isAllowedApiRequest('/api/admin/payments/tax', 'GET'))
  assert.ok(isAllowedApiRequest('/api/admin/payments/tax', 'HEAD'))
  assert.ok(isAllowedApiRequest('/api/admin/payments/recovery', 'GET'))
  assert.ok(isAllowedApiRequest('/api/admin/payments/recovery', 'HEAD'))
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal(isAllowedApiRequest('/api/admin/payments/recovery', method), false)
  assert.equal(isAllowedApiRequest('/api/admin/payments/recovery/extra', 'GET'), false)
  assert.equal(isAllowedApiRequest('/api/admin/payments/orders/corder123/sync', 'POST'), true)
  assert.equal(isAllowedApiRequest('/api/admin/payments/orders/corder123/sync', 'GET'), false)
  assert.equal(isAllowedApiRequest('/api/admin/payments/orders/corder123/sync/extra', 'POST'), false)
  assert.equal(isAllowedApiRequest('/api/admin/payments/orders/corder123/refund', 'POST'), false)
  assert.equal(isAllowedApiRequest('/api/payments/stripe/webhook', 'POST'), false)
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal(isAllowedApiRequest('/api/admin/payments/tax', method), false)
  assert.equal(isAllowedApiRequest('/api/admin/payments/tax/extra', 'GET'), false)
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal(isAllowedApiRequest('/api/admin/payments/environment', method), false)
  for (const path of ['/api/admin/payments', '/api/admin/payments/charge', '/api/admin/payments/environment/extra']) assert.equal(isAllowedApiRequest(path, 'GET'), false)
  assert.ok(isAllowedApiRequest('/api/promos/validate', 'POST'))
  assert.ok(isAllowedApiRequest('/api/campaigns/preview', 'POST'))
  for (const [path, method] of [['/api/auth/login', 'POST'], ['/api/auth/me', 'GET'], ['/api/auth/logout', 'POST'], ['/api/admin-auth/get-session', 'GET'], ['/api/admin/orders/123', 'GET'], ['/api/admin/media', 'POST'], ['/api/admin/customers/123/pets/456/photo', 'GET'], ['/api/products', 'POST'], ['/api/products/123/images', 'PATCH'], ['/api/products/admin/library', 'GET'], ['/api/storefront/content', 'GET'], ['/api/campaigns/public', 'GET'], ['/api/media/123/thumbnail', 'HEAD']]) assert.ok(isAllowedApiRequest(path, method), `${method} ${path}`)
  for (const [path, method] of [['/api/account', 'GET'], ['/api/checkout', 'POST'], ['/api/customer-auth/sign-up/email', 'POST'], ['/api/admin-auth/sign-up/email', 'POST'], ['/api/auth/me', 'POST'], ['/api/products/name', 'POST'], ['/api/admin/unknown', 'GET'], ['/api/admin/orders/%2e%2e', 'GET'], ['/api/admin/orders/../x', 'GET'], ['/api//admin/orders', 'GET'], ['/api/admin/orders', 'TRACE'], ['/https://evil.example.test', 'GET'], ['/api/admin/orders\\x', 'GET']]) assert.equal(isAllowedApiRequest(path, method), false, `${method} ${path}`)
})

test('same API path/query reaches a fixed backend, with only necessary headers and app cookies', () => {
  const request = new Request('https://admin.example.test/api/admin/orders?status=PAID', { headers: {
    cookie: '__Secure-doggy-admin.session_token=synthetic; _vercel_jwt=private-team-session; other=private',
    'x-shop-admin-gateway': 'spoofed', authorization: 'private', 'x-forwarded-host': 'evil.example.test',
    origin: 'https://admin.example.test', 'content-type': 'application/json', 'x-media-folder': 'website',
  } })
  const plan = createGatewayPlan(request, env)
  assert.equal(plan.target.href, 'https://api.example.test/api/admin/orders?status=PAID')
  assert.equal(plan.headers.get('x-shop-admin-gateway'), env.ADMIN_GATEWAY_SECRET)
  assert.equal(plan.headers.get('cookie'), '__Secure-doggy-admin.session_token=synthetic')
  assert.equal(plan.headers.get('authorization'), null)
  assert.equal(plan.headers.get('x-forwarded-host'), null)
  assert.equal(plan.headers.get('origin'), 'https://admin.example.test')
  assert.equal(plan.headers.get('x-media-folder'), 'website')
})

test('customer session controls use the existing staff gateway family', () => {
  const path = '/api/admin/customers/customer-1/sessions'
  assert.ok(isAllowedApiRequest(path, 'GET'))
  const plan = createGatewayPlan(new Request('https://admin.example.test' + path + '/revoke-all', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: 'doggy-admin.session_token=fixture-admin; better-auth.session_token=fixture-customer',
    },
  }), env)
  assert.equal(plan.target.pathname, path + '/revoke-all')
  assert.equal(plan.headers.get('content-type'), 'application/json')
  assert.equal(plan.headers.get('cookie'), 'doggy-admin.session_token=fixture-admin')
})

test('Batch Planner forwards only its staff workspace and explicit posting commands', () => {
  const path = '/api/admin/batch-planner'
  for (const method of ['GET', 'HEAD']) assert.ok(isAllowedApiRequest(path, method))
  for (const resource of ['receipts', 'batches', 'weigh-ins']) {
    assert.ok(isAllowedApiRequest(path + '/' + resource, 'POST'))
    for (const method of ['GET', 'PATCH', 'PUT', 'DELETE']) assert.equal(isAllowedApiRequest(path + '/' + resource, method), false)
  }
  assert.equal(isAllowedApiRequest(path + '/batches/fixture', 'POST'), false)
  assert.equal(isAllowedApiRequest(path, 'POST'), false)
  const finish = path + '/weigh-ins/31c4fdb0-1234-4818-b8a8-b5a27fb18146/finish'
  assert.equal(isAllowedApiRequest(finish, 'POST'), true)
  assert.equal(isAllowedApiRequest(finish, 'GET'), false)
  assert.equal(isAllowedApiRequest(path + '/weigh-ins/not-a-uuid/finish', 'POST'), false)
})

const accountEndpoints = [
  ['GET', '/api/admin/accounts'],
  ['POST', '/api/admin/accounts/invitations'],
  ['POST', '/api/admin/accounts/invitations/revoke'],
  ['POST', '/api/auth/accept-invitation'],
]
const adminOrigin = 'https://admin.example.test'

for (const [method, path] of accountEndpoints) {
  const plan = (pathname, requestMethod, headers) => createGatewayPlan(
    new Request(adminOrigin + pathname, { method: requestMethod, headers }), env,
  )

  test(`staff gateway forwards only exact ${method} ${path} without a query`, () => {
    const headers = method === 'POST' ? { origin: adminOrigin } : {}
    const allowed = plan(path, method, headers)
    assert.equal(allowed?.target.href, env.ADMIN_API_ORIGIN + path)
    assert.equal(allowed.headers.get('x-shop-admin-gateway'), env.ADMIN_GATEWAY_SECRET)
    for (const variant of [path + '/', path + '/extra', path + '?fixture=1']) {
      assert.equal(plan(variant, method, headers), null, variant)
    }
    for (const other of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].filter(value => value !== method)) {
      assert.equal(plan(path, other, { origin: adminOrigin }), null, other)
    }
  })

  if (method === 'POST') {
    test(`staff gateway requires explicit same-origin evidence for ${path}`, () => {
      for (const headers of [
        {},
        { 'sec-fetch-site': 'same-origin' },
        { origin: 'null' },
        { origin: 'https://shop.example.test' },
        { origin: adminOrigin, 'sec-fetch-site': 'same-site' },
      ]) assert.equal(plan(path, method, headers), null)
      const allowed = plan(path, method, { origin: adminOrigin, 'sec-fetch-site': 'same-origin' })
      assert.equal(allowed?.headers.get('origin'), adminOrigin)
    })
  }
}

test('routing helper overrides upstream headers, preserves streaming body ownership and disables cache', async () => {
  Object.assign(process.env, env)
  const request = new Request('https://admin.example.test/api/auth/login', { method: 'POST', body: '{"fixture":true}', headers: { 'content-type': 'application/json' } })
  const response = proxy(request)
  assert.equal(request.bodyUsed, false)
  assert.equal(response.headers.get('x-middleware-rewrite'), 'https://api.example.test/api/auth/login')
  assert.equal(response.headers.get('x-middleware-request-x-shop-admin-gateway'), env.ADMIN_GATEWAY_SECRET)
  assert.equal(response.headers.get('x-shop-admin-gateway'), null)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(await response.text(), '')
})

test('the public shop or sibling host cannot use a signed-in browser as a staff proxy', () => {
  for (const headers of [{ origin: 'https://shop.example.test' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { origin: 'https://admin.example.test', 'sec-fetch-site': 'cross-site' }]) {
    assert.equal(createGatewayPlan(new Request('https://admin.example.test/api/products', { method: 'POST', headers }), env), null)
  }
  for (const headers of [{ origin: 'https://admin.example.test', 'sec-fetch-site': 'same-origin' }, { 'sec-fetch-site': 'none' }, {}]) {
    assert.ok(createGatewayPlan(new Request('https://admin.example.test/api/auth/me', { headers }), env))
  }
  Object.assign(process.env, env)
  const denied = proxy(new Request('https://admin.example.test/api/products', { method: 'POST', headers: { origin: 'https://shop.example.test', 'sec-fetch-site': 'cross-site' } }))
  assert.equal(denied.status, 404)
  assert.equal(denied.headers.get('x-middleware-rewrite'), null)
  assert.equal(denied.headers.get('x-middleware-request-x-shop-admin-gateway'), null)
})

test('unknown routes and misconfigured deployments fail closed without redirect or secret', async () => {
  Object.assign(process.env, env)
  assert.equal(proxy(new Request('https://admin.example.test/api/account')).status, 404)
  delete process.env.ADMIN_GATEWAY_SECRET
  const response = proxy(new Request('https://admin.example.test/api/auth/me'))
  assert.equal(response.status, 503)
  assert.equal(response.headers.get('x-middleware-rewrite'), null)
  assert.deepEqual(await response.json(), { success: false, message: 'The admin connection is temporarily unavailable.' })
})
