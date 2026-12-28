import { adminNotFoundRoute, adminRoutes } from '@app/router/admin.routes.js'
import { publicRoutes } from '@app/router/public.routes.js'
import { createBlueprintCoverage } from './blueprintCoverage.js'
import { createBlueprintPageLayouts } from './blueprintPageLayouts.js'
import { maps } from './blueprintMaps.js'
import services from './data/service-inventory.json'

const coverage = createBlueprintCoverage({
  publicRoutes,
  adminRoutes: [...adminRoutes, adminNotFoundRoute],
  services,
  maps,
})
export const blueprintCatalogue = { ...coverage, pages: createBlueprintPageLayouts(coverage.pages, maps) }
