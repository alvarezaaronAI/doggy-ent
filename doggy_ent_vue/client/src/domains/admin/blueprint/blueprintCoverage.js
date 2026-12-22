const absolutePath = (path, parent) => path.startsWith('/') ? path : [parent, path].filter(Boolean).join('/')
const humanize = name => name.replace(/^policy-/, '').replace(/[-_]+/g, ' ').replace(/(^|\s)\w/g, word => word.toUpperCase())

const pageNames = {
  'home': 'Home',
  'not-found': 'Page not found',
  'meet-brand': 'Meet Chase and Evie',
  'campaign-detail': 'Giving campaign',
  'order-success': 'Order confirmation',
  'policy-cookies': 'Cookies & storage',
  'policy-shipping': 'Shipping & returns',
  'account-sign-in': 'Sign in',
  'account-dashboard': 'Account overview',
  'account-create': 'Create account',
  'account-verify-email': 'Verify email',
  'account-reset-password': 'Reset password',
  'admin-dashboard': 'Admin overview',
  'admin-accounts': 'Admin accounts',
  'admin-not-found': 'Admin page not found',
  'admin-system-blueprint': 'System Blueprint',
}

const integrations = [
  { id: 'stripe', name: 'Stripe payments', files: ['server/src/domains/payments/services/stripe.payment.js'] },
  { id: 'stripe-tax', name: 'Stripe Tax', files: ['server/src/shared/services/tax.service.js'] },
  { id: 'resend', name: 'Resend email', files: ['server/src/domains/emails/services/emailProvider.service.js'] },
  { id: 'shippo', name: 'Shippo tracking', files: ['server/src/domains/shipping/services/shippo.service.js'] },
  { id: 'better-auth', name: 'Better Auth customer engine', files: ['server/src/domains/auth/services/customerAuth.service.js'] },
  { id: 'google-oauth', name: 'Google customer sign-in', files: ['server/src/domains/auth/utils/customerGoogle.js'] },
  { id: 'better-auth-admin', name: 'Better Auth staff engine', files: ['server/src/domains/auth/services/adminAuth.service.js'] },
  { id: 'better-auth-dashboard', name: 'Better Auth dashboard', files: ['server/src/domains/auth/services/customerAuth.service.js'] },
  { id: 'postgres', name: 'Prisma / PostgreSQL', files: ['server/prisma/schema.prisma'] },
  { id: 'vercel-storefront', name: 'Vercel storefront hosting', files: ['client/vercel.json'] },
  { id: 'vercel-customer-gateway', name: 'Vercel customer API gateway', files: ['client/proxy.js', 'client/runtime/customerGateway.js'] },
  { id: 'vercel-admin', name: 'Vercel protected Admin and API gateway', files: ['admin/vercel.json', 'admin/runtime/gateway.js'] },
  { id: 'railway', name: 'Railway API hosting', files: ['server/package.json', 'server/src/server.js'] },
]

export function listBlueprintPages(routes, group, parent = '') {
  return routes.flatMap(route => {
    const path = absolutePath(route.path, parent)
    if (route.children) return listBlueprintPages(route.children, group, path)
    if (!route.name) return []
    return [{
      id: route.name,
      name: pageNames[route.name] || humanize(route.name.replace(/^(account|admin)-/, '')),
      path,
      group: group === 'Admin' ? group : path.startsWith('/account') ? 'Account' : 'Storefront',
    }]
  })
}

export function createBlueprintCoverage({ publicRoutes, adminRoutes, services, maps }) {
  const mapFiles = maps.map(({ id, title, nodes }) => ({
    id, title,
    files: new Set(Object.values(nodes).flatMap(node => [node.file, ...node.related])),
  }))
  const pages = [...listBlueprintPages(publicRoutes, 'Storefront'), ...listBlueprintPages(adminRoutes, 'Admin')]
  const pagesWithMaps = pages.map(page => ({
    ...page,
    maps: maps.filter(map => map.pages.includes(page.path) && (!map.pageIds || map.pageIds.includes(page.id)))
      .map(({ id, title }) => ({ id, title })),
  }))
  function markCoverage(row, files) {
    return { ...row, maps: mapFiles.filter(map => files.some(file => map.files.has(file))) }
  }
  return {
    pages: pagesWithMaps,
    services: services.map(path => markCoverage({
      id: path, name: path.split('/').at(-1), path, group: path.startsWith('server/') ? 'Server' : 'Client',
    }, [path])),
    integrations: integrations.map(({ files, ...row }) => ({
      ...row, files, path: files.join(' · '), group: 'Integration',
      maps: maps.filter(map => map.integrations?.includes(row.id)).map(({ id, title }) => ({ id, title })),
    })),
  }
}
