import { adminNotFoundRoute, adminRoutes } from '@app/router/admin.routes.js'
import { publicRoutes } from '@app/router/public.routes.js'
import { createBlueprintCoverage } from './blueprintCoverage.js'
import { maps } from './blueprintMaps.js'
import services from './data/service-inventory.json'

export const blueprintCatalogue = createBlueprintCoverage({
  publicRoutes,
  adminRoutes: [...adminRoutes, adminNotFoundRoute],
  services,
  maps,
})
