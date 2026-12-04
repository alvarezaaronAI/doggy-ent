export const privateAdminRoutes = [{
  path: 'system-blueprint',
  name: 'admin-system-blueprint',
  props: { simulationOnly: true },
  component: () => import('../../domains/admin/blueprint/AdminSystemBlueprintView.vue'),
}]
