const manifests = import.meta.glob([
  './data/*.json',
  '!./data/blueprint.schema.json',
  '!./data/service-inventory.json',
], { eager: true, import: 'default' })

const byTitle = (a, b) => a.title.localeCompare(b.title, 'en')
const group = map => map.id.startsWith('admin-') ? 'Admin'
  : map.id.startsWith('account-') ? 'Customer account' : 'Storefront and checkout'

const entries = Object.values(manifests)
const first = entries.find(map => map.id === 'storefront-startup')
const ordered = [first, ...entries.filter(map => map !== first).sort(byTitle)]

export const mapGroups = ['Storefront and checkout', 'Customer account', 'Admin'].map(
  label => [label, ordered.filter(map => group(map) === label)],
)
export const maps = mapGroups.flatMap(([, maps]) => maps)
