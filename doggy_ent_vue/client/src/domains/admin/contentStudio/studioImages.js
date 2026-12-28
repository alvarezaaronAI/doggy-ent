import { onScopeDispose, ref, watch } from 'vue'

const assets = import.meta.glob([
  '../../../assets/images/brand/**/*.webp',
  '../../../../../assets/brand/test-products/*.webp',
], { eager: true, import: 'default' })
const samples = Object.fromEntries(Object.entries(assets).map(([path, url]) => [
  path.includes('/test-products/') ? 'products/' + path.split('/').pop() : path.split('/brand/').pop(), url,
]))
export const sampleImage = item => item.sample === 'logo' ? '/email-assets/paw.png' : samples[item.sample]

export function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function useStudioImages(page, records, api) {
  const images = ref({})
  const failed = ref(false)
  const revisions = new Map()
  function release(id) {
    revisions.delete(id)
    if (images.value[id]) URL.revokeObjectURL(images.value[id])
    delete images.value[id]
  }
  onScopeDispose(() => revisions.forEach((_, id) => release(id)))
  watch([page, records], ([current, entries]) => {
    // Keep unchanged photos across text saves, not the full private library.
    const ids = new Set(current.items.filter(item => item.kind === 'image').map(item => item.id))
    ids.add('identity.mark')
    if (current.id === 'home') {
      for (const key of ['chicken', 'beef', 'lamb']) ids.add('product-' + key + '.cover')
    }
    for (const [id, rev] of revisions) {
      if (!ids.has(id) || entries[id]?.revision !== rev) release(id)
    }
    failed.value = false
    for (const id of ids) {
      const draft = entries[id]
      if (!draft || revisions.has(id)) continue
      revisions.set(id, draft.revision)
      api.image(draft).then(blob => {
        if (revisions.get(id) !== draft.revision || images.value[id]) return
        images.value[id] = URL.createObjectURL(blob)
      }).catch(() => {
        if (revisions.get(id) !== draft.revision || images.value[id]) return
        release(id)
        failed.value = true
      })
    }
  }, { immediate: true })
  return { images, failed }
}
