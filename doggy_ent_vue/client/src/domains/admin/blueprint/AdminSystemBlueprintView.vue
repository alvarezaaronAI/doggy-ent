<script setup>
import { Activity, FlaskConical, ListChecks, Orbit, Pause, Play, RefreshCw, SkipForward } from '@lucide/vue'
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AdminPageHeader from '../components/AdminPageHeader.vue'
import BlueprintCanvas from './BlueprintCanvas.vue'
import BlueprintInspector from './BlueprintInspector.vue'
import { mapGroups, maps } from './blueprintMaps.js'
import { useBlueprintIncidents } from './useBlueprintIncidents'
import { useBlueprintPlayback } from './useBlueprintPlayback'

const BlueprintCoverage = defineAsyncComponent(() => import('./BlueprintCoverage.vue'))
const props = defineProps({ simulationOnly: Boolean })
const mode = ref('simulation'), mapId = ref(maps[0].id)
const coverageOpened = ref(false)
const map = computed(() => maps.find(item => item.id === mapId.value))
const scenarioId = ref(map.value.scenarios[0].id)
const selected = ref(Object.keys(map.value.nodes)[0])
const perspective = ref(0)
const runButton = ref(null)
const replayControls = ref(null)
const mapSelector = ref(null)
const groups = computed(() => {
  const result = new Map()
  for (const item of map.value.scenarios) {
    if (!result.has(item.group)) result.set(item.group, [])
    result.get(item.group).push(item)
  }
  return result
})
const selectedScenario = computed(() => map.value.scenarios.find(item => item.id === scenarioId.value))
const {
  scenario, index, progress, playing, reducedMotion, step, finished, failed, visited,
  start, next, stop, resume, clear,
} = useBlueprintPlayback()
const { byNode, status, loading, saving, error, checkedAt, refresh, resolve } = useBlueprintIncidents(map)
const monitoring = computed(() => mode.value === 'observed')
const finalEdge = computed(() => scenario.value && map.value.edges[scenario.value.steps.at(-1).edges.at(-1)])
const failedEdges = computed(() => failed.value ? scenario.value.steps.at(-1).edges : [])
const links = (from, to) => {
  const ids = new Set(Object.values(map.value.edges).filter(edge => edge[from] === selected.value).map(edge => edge[to]))
  return [...ids].map(id => ({ id, name: map.value.nodes[id].name }))
}
const incoming = computed(() => links('to', 'from'))
const outgoing = computed(() => links('from', 'to'))
const selectedNode = computed(() => map.value.nodes[selected.value])
let refreshTimer

function openMap(id) {
  mapId.value = id
  mode.value = 'simulation'
  void nextTick(() => mapSelector.value?.focus())
}

watch(finished, complete => {
  if (!complete) return
  selected.value = failed.value || finalEdge.value?.to || selected.value
  if (replayControls.value?.contains(document.activeElement)) void nextTick(() => runButton.value?.focus())
})
watch(scenarioId, clear)
watch(mapId, () => {
  clear()
  scenarioId.value = map.value.scenarios[0].id
  selected.value = Object.keys(map.value.nodes)[0]
  perspective.value = 0
})
watch(mode, value => {
  clear()
  clearInterval(refreshTimer)
  if (value === 'coverage') coverageOpened.value = true
  if (value === 'observed') {
    void refresh()
    refreshTimer = setInterval(() => { if (!document.hidden) void refresh() }, 20000)
  }
})
onBeforeUnmount(() => clearInterval(refreshTimer))
</script>

<template>
  <section class="admin-page">
    <AdminPageHeader title="System Blueprint" eyebrow="Operations" />
    <div class="blueprint-workspace">
      <header class="flex flex-wrap items-center justify-between gap-3 px-3 pt-4 pb-3 sm:px-5">
        <div>
          <span class="text-xs text-emerald-100/75">Blueprint / Schema v{{ map.schemaVersion }}</span>
          <h2>{{ map.title }}</h2>
        </div>
        <span class="rounded border border-emerald-100/25 px-2 py-1 text-xs">{{ props.simulationOnly ? 'Simulation only' : 'Private development' }}</span>
      </header>
      <div class="flex flex-wrap gap-1.5 px-3 pb-3 sm:px-5" role="group" aria-label="Blueprint mode">
        <button type="button" class="blueprint-command" :aria-pressed="mode === 'simulation'" @click="mode = 'simulation'">
          <FlaskConical :size="16" aria-hidden="true" /> Simulations
        </button>
        <button v-if="!props.simulationOnly" type="button" class="blueprint-command" :aria-pressed="monitoring" @click="mode = 'observed'">
          <Activity :size="16" aria-hidden="true" /> Observed issues
        </button>
        <button type="button" class="blueprint-command" :aria-pressed="mode === 'coverage'" @click="mode = 'coverage'">
          <ListChecks :size="16" aria-hidden="true" /> Coverage
        </button>
      </div>
      <BlueprintCoverage v-if="coverageOpened" v-show="mode === 'coverage'" @open-map="openMap" />
      <template v-if="mode !== 'coverage'">
      <div class="grid gap-1 border-t border-emerald-100/15 px-3 pt-3 text-xs sm:px-5">
        <label for="blueprint-map" class="font-semibold">Blueprint map</label>
        <select
          id="blueprint-map" ref="mapSelector" v-model="mapId"
          class="min-h-11 w-full rounded-md border border-[#50695e] bg-[#22342d] px-2 text-sm text-[#eff5f1] sm:max-w-sm"
        >
          <optgroup v-for="[name, options] in mapGroups" :key="name" :label="name">
            <option v-for="item in options" :key="item.id" :value="item.id">{{ item.title }}</option>
          </optgroup>
        </select>
      </div>
      <section v-if="!monitoring" aria-label="Simulation library" class="flex flex-wrap items-end gap-2 px-3 py-3 sm:px-5">
        <div class="grid min-w-0 grow gap-1 text-xs sm:max-w-sm">
          <label for="blueprint-scenario" class="font-semibold">Simulation library</label>
          <select id="blueprint-scenario" v-model="scenarioId" class="min-h-11 w-full rounded-md border border-[#50695e] bg-[#22342d] px-2 text-sm text-[#eff5f1]">
            <optgroup v-for="[name, options] in groups" :key="name" :label="name">
              <option v-for="option in options" :key="option.id" :value="option.id">{{ option.title }}</option>
            </optgroup>
          </select>
        </div>
        <div ref="replayControls" class="flex flex-wrap gap-1.5">
          <button ref="runButton" type="button" class="blueprint-command blueprint-primary" @click="start(selectedScenario)">
            <Play :size="15" aria-hidden="true" /> {{ scenario ? 'Restart simulation' : 'Run simulation' }}
          </button>
          <button v-if="step && !reducedMotion" type="button" class="blueprint-command" @click="playing ? stop() : resume()">
            <Pause v-if="playing" :size="15" aria-hidden="true" /><Play v-else :size="15" aria-hidden="true" />
            {{ playing ? 'Pause' : 'Resume' }}
          </button>
          <button v-if="step" type="button" class="blueprint-command" @click="stop(); next()">
            <SkipForward :size="15" aria-hidden="true" /> Next step
          </button>
        </div>
      </section>
      <section v-else aria-label="Observed issue controls" class="flex flex-wrap items-center gap-2 border-t border-emerald-100/15 px-3 py-3 sm:px-5">
        <button type="button" class="blueprint-command" :disabled="loading || saving" @click="refresh">
          <RefreshCw :size="15" aria-hidden="true" /> Refresh history
        </button>
        <RouterLink class="blueprint-command" :to="{ name: 'admin-internal-issues' }">Internal issues</RouterLink>
        <span v-if="loading" role="status" class="text-xs">Checking local history</span>
        <span v-else-if="checkedAt" class="text-xs text-emerald-100/75">Checked {{ checkedAt.toLocaleTimeString() }}</span>
        <p v-if="error" role="alert" class="w-full text-sm text-red-200">{{ error }}</p>
      </section>
      <div class="flex flex-wrap items-center justify-between gap-2 border-y border-emerald-100/15 bg-[#1d2d26] px-3 py-2 sm:px-5">
        <p v-if="!monitoring" role="status" class="min-w-0 flex-1 text-sm">
          <strong class="mr-2 font-mono text-xs text-[#f8e47f]">
            {{ finished ? (failed ? 'STOPPED' : 'DONE') : step ? index + 1 + ' / ' + scenario.steps.length : 'SIMULATION' }}
          </strong>
          {{ finished ? scenario.outcome : step ? step.text : 'No real emails, payments or provider requests' }}
        </p>
        <span v-else class="text-xs text-emerald-100/75">Observed failures · Local database only</span>
        <button type="button" class="blueprint-command" @click="perspective++">
          <Orbit :size="16" aria-hidden="true" /> Orbit view
        </button>
      </div>
      <BlueprintCanvas
        :key="map.id" :map="map" :selected="selected" :active="step?.edges" :visited="visited" :failed="failed" :failed-edges="failedEdges"
        :progress="progress" :animate="!reducedMotion" :perspective="perspective" :observed="monitoring ? status : {}"
        @select="selected = $event"
      />
      <div class="flex flex-wrap gap-x-4 gap-y-1 border-t border-emerald-100/15 px-3 py-2 text-xs text-emerald-100/75 sm:px-5" aria-label="Map legend">
        <span class="text-[#b4e0c6]">■ Vue widget</span>
        <span class="text-[#a7cee9]">■ Browser logic</span>
        <span class="text-[#eee19b]">■ Server</span>
        <span class="text-[#e8bdab]">■ Provider</span>
        <span class="text-[#bfcce1]">■ Database</span>
        <span>Dashed arrow: response</span>
        <template v-if="monitoring">
          <span class="text-red-200">Open incident</span><span class="text-amber-200">Monitoring</span><span>No incident observed</span>
        </template>
      </div>
      <BlueprintInspector
        :node="selectedNode" :incoming="incoming" :outgoing="outgoing"
        :incidents="byNode[selected]" :monitoring="monitoring" :available="!!checkedAt" :busy="loading || saving"
        @resolve="resolve" @select="selected = $event"
      />
      <details v-if="scenario && !monitoring" class="border-t border-emerald-100/15 px-3 text-sm sm:px-5">
        <summary class="cursor-pointer py-3">Simulation steps</summary>
        <ol class="mb-4 list-decimal space-y-1 pl-6">
          <li v-for="(item, position) in scenario.steps" :key="position" :aria-current="position === index ? 'step' : undefined">
            {{ item.text }}
          </li>
        </ol>
      </details>
      </template>
    </div>
  </section>
</template>

<style>
.blueprint-workspace{background:#111d19;color:#e5efea;color-scheme:dark}
.admin-workspace .blueprint-workspace :is(h2,h3){color:inherit}
.blueprint-workspace .blueprint-command{
  display:inline-flex;min-height:42px;align-items:center;justify-content:center;gap:6px;
  border:1px solid #50695e;border-radius:6px;padding:5px 9px;
  background:#22342d;color:#eff5f1;font-size:13px;font-weight:600;text-align:left;cursor:pointer
}
.blueprint-workspace .blueprint-command:hover:not(:disabled){border-color:#b4e0c6}
.blueprint-workspace .blueprint-command[aria-pressed="true"]{background:#304a3c;border-color:#b4e0c6}
.blueprint-workspace .blueprint-command.blueprint-primary{color:#282515;background:#f8e47f;border-color:#f8e47f}
.blueprint-workspace .blueprint-command:disabled{opacity:.58;cursor:not-allowed}
.blueprint-workspace :is(button,a,select,summary):focus-visible{outline:2px solid #b4e0c6;outline-offset:2px}
.blueprint-workspace [aria-current="step"]{color:#f8e47f;font-weight:600}
@media(pointer:coarse){.blueprint-workspace .blueprint-command{min-height:44px}}
</style>
