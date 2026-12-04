import { createApplicationRouter } from './createApplicationRouter.js'
import { adminNotFoundRoute, adminRoutes } from './admin.routes.js'

export default createApplicationRouter({ routes: [
  { path: '/', redirect: '/admin' },
  ...adminRoutes,
  adminNotFoundRoute,
] })
