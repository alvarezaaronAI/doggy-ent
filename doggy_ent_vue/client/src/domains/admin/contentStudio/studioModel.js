export const stateLabels = { needed: 'Needed', submitted: 'In review', changes: 'Needs edits', approved: 'Approved' }
export const stateOf = (item, records) => records[item.id]?.status || 'needed'
export const bySection = items => Object.entries(Object.groupBy(items, item => item.section))
export const forDevice = (item, device) => !item.device || item.device === 'both' || item.device === device

// Working set for the first three products. Other templates remain searchable.
export function isEssential({ id }) {
  const [page, area, field] = id.split('.')
  if (page === 'identity') return ['mark','favicon','wordmark','email-logo','monogram','announcement','social'].includes(area)
    || area === 'header' && field === 'name' || area === 'footer' && ['intro', 'tagline'].includes(field)
  if (page === 'home') return ['hero','title','about'].includes(area)
    || area === 'process' && ['image','caption','alt'].includes(field) || area === 'giving' && field === 'image'
  if (page === 'story') return ['hero','title','origin','chase','evie'].includes(area) || area === 'moments' && field === 'image'
  return ['product-chicken','product-beef','product-lamb'].includes(page)
}

export function countItems(items, records) {
  const result = { needed: 0, submitted: 0, approved: 0, changes: 0 }
  for (const item of items) result[stateOf(item, records)]++
  return result
}

export function findTasks(items, records, state, query) {
  const match = query.toLowerCase().trim()
  return items.filter(item => (!state || stateOf(item, records) === state)
    && (!match || [item.section, item.title, item.kind, item.device, item.kind === 'text' && item.sample]
      .some(value => value && value.toLowerCase().includes(match))))
}

export function sizeLabel(item) {
  if (item.kind !== 'image') return 'Text'
  return item.width + ' × ' + item.height + ' px · ' + ({ both: 'Both sizes', desktop: 'Desktop', mobile: 'Mobile' })[item.device]
}

// A partial delivery is a list of approved replacements, never a new storefront document.
export function handoff(pages, records) {
  return pages.flatMap(page => page.items.flatMap(item => {
    const draft = records[item.id]
    if (draft?.status !== 'approved' || item.kind !== draft.kind) return []
    return [{
      id: item.id, page: page.title, section: item.section, title: item.title, revision: draft.revision,
      ...(item.kind === 'text' ? { text: draft.text } : {
        file: item.id + '.webp', width: draft.width, height: draft.height,
        device: item.device, target: [item.width, item.height],
      }),
    }]
  }))
}
