import { computed, onMounted, onScopeDispose, ref, shallowRef } from 'vue'

export function useBlueprintPlayback() {
  const scenario = shallowRef(null)
  const index = ref(-1), progress = ref(0), playing = ref(false), reducedMotion = ref(false)
  const step = computed(() => scenario.value?.steps[index.value] || null)
  const finished = computed(() => scenario.value && index.value === scenario.value.steps.length)
  const failed = computed(() => scenario.value?.failure
    && index.value >= scenario.value.steps.length - 1 ? scenario.value.failure : null)
  const visited = computed(() => new Set(scenario.value?.steps.slice(0, Math.max(0, index.value)).flatMap(s => s.edges)))
  let frame, previous, media

  function stop() {
    playing.value = false
    cancelAnimationFrame(frame)
    previous = null
  }
  function clear() {
    stop()
    scenario.value = null
    index.value = -1
    progress.value = 0
  }
  function next() {
    if (!step.value) return
    index.value++
    progress.value = 0
    if (finished.value) stop()
  }
  function tick(now) {
    if (!playing.value) return
    if (previous !== null) progress.value += Math.min(now - previous, 100) / 850
    previous = now
    if (progress.value >= 1) next()
    if (playing.value) frame = requestAnimationFrame(tick)
  }
  function resume() {
    if (!step.value || reducedMotion.value || playing.value) return
    playing.value = true
    previous = null
    frame = requestAnimationFrame(tick)
  }
  function start(nextScenario) {
    clear()
    scenario.value = nextScenario
    index.value = 0
    resume()
  }
  function syncMotion() {
    reducedMotion.value = media.matches
    if (media.matches) stop()
  }
  onMounted(() => {
    media = window.matchMedia('(prefers-reduced-motion: reduce)')
    syncMotion()
    media.addEventListener('change', syncMotion)
  })
  onScopeDispose(() => {
    if (frame !== undefined) stop()
    media?.removeEventListener('change', syncMotion)
  })
  return { scenario, index, progress, playing, reducedMotion, step, finished, failed, visited, start, next, stop, resume, clear }
}
