import { onMounted, onUnmounted, watch } from 'vue'

export function usePolicyMetadata(page) {
  let previousTitle, robots, previousRobots, draftRobots, stop
  function restoreRobots() {
    draftRobots?.remove()
    draftRobots = null
    if (robots && previousRobots != null) robots.setAttribute('content', previousRobots)
    else robots?.removeAttribute('content')
  }
  onMounted(() => {
    previousTitle = document.title
    robots = document.querySelector('meta[name="robots"]')
    previousRobots = robots?.getAttribute('content')
    stop = watch(page, value => {
      document.title = `${value.label} | Chase & Evie Co.${value.effectiveOn ? '' : ' | Draft'}`
      if (value.effectiveOn) {
        restoreRobots()
        return
      }
      if (!robots && !draftRobots) {
        draftRobots = document.createElement('meta')
        draftRobots.name = 'robots'
        document.head.append(draftRobots)
      }
      const tag = robots || draftRobots
      tag.setAttribute('content', 'noindex, nofollow')
    }, { immediate: true })
  })
  onUnmounted(() => {
    stop?.()
    if (previousTitle != null) document.title = previousTitle
    restoreRobots()
  })
}
