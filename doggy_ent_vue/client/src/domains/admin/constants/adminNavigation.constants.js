import { SYSTEM_BLUEPRINT_AVAILABLE } from './adminFeatures.constants.js'

export const SYSTEM_BLUEPRINT_PREVIEW_URL =
  'https://doggy-ent-admin-98keaqm3k-alvarezaaronais-projects.vercel.app/admin/system-blueprint'

export const ADMIN_NAVIGATION = Object.freeze([
  {
    label: 'Workspace & orders',
    items: [
      { label: 'Overview', to: '/admin', icon: 'overview', exact: true },
      { label: 'Orders', to: '/admin/orders', icon: 'orders' },
      { label: 'Shipments', to: '/admin/shipments', icon: 'shipments' },
    ],
  },
  {
    label: 'Customers',
    items: [
      { label: 'Customers', to: '/admin/customers', icon: 'customers' },
      { label: 'Order issues', to: '/admin/order-issues', icon: 'support' },
    ],
  },
  {
    label: 'Catalog & website',
    items: [
      { label: 'Products', to: '/admin/products', icon: 'products' },
      { label: 'Website UI', to: '/admin/website', icon: 'website' },
      { label: 'Promos', to: '/admin/promos', icon: 'promos' },
      { label: 'Campaigns', to: '/admin/campaigns', icon: 'campaigns' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Email templates', to: '/admin/email-templates', icon: 'notifications' },
      {
        label: 'Notifications',
        to: '/admin/notifications',
        icon: 'notifications',
      },
      { label: 'Reports', to: '/admin/reports', icon: 'reports' },
      {
        label: 'System Blueprint',
        icon: 'blueprint',
        ...(SYSTEM_BLUEPRINT_AVAILABLE
          ? { to: '/admin/system-blueprint' }
          : { href: SYSTEM_BLUEPRINT_PREVIEW_URL }),
      },
      {
        label: 'Internal issues',
        to: '/admin/internal-issues',
        icon: 'issues',
      },
    ],
  },
])

export function isAdminNavActive(path, item) {
  if (!item.to) return false
  return item.exact
    ? path === item.to
    : path === item.to || path.startsWith(`${item.to}/`)
}
