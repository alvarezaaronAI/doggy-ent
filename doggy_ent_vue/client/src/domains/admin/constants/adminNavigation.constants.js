import { SYSTEM_BLUEPRINT_AVAILABLE } from './adminFeatures.constants.js'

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
      { label: 'Content Studio', to: '/admin/content-studio', icon: 'studio' },
      { label: 'Promos', to: '/admin/promos', icon: 'promos' },
      { label: 'Campaigns', to: '/admin/campaigns', icon: 'campaigns' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Admin accounts', to: '/admin/accounts', icon: 'accounts' },
      { label: 'Email templates', to: '/admin/email-templates', icon: 'notifications' },
      {
        label: 'Notifications',
        to: '/admin/notifications',
        icon: 'notifications',
      },
      { label: 'Reports', to: '/admin/reports', icon: 'reports' },
      { label: 'Batch Planner', to: '/admin/batch-planner', icon: 'products' },
      ...(SYSTEM_BLUEPRINT_AVAILABLE ? [
        { label: 'System Blueprint', to: '/admin/system-blueprint', icon: 'blueprint' },
      ] : []),
      {
        label: 'Internal issues',
        to: '/admin/internal-issues',
        icon: 'issues',
      },
    ],
  },
])

export function isAdminNavActive(path, item) {
  return item.exact
    ? path === item.to
    : path === item.to || path.startsWith(`${item.to}/`)
}
