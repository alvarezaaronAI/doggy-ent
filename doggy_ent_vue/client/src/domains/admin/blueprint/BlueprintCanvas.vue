<script setup>
import { Braces, CircleAlert, Database, PanelsTopLeft, Plug, Server, Timer } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getBlueprintLayout, pointOnBlueprintPath, projectBlueprintPoint, viewAngles } from './blueprintGeometry'

const props = defineProps({
  map: { type: Object, required: true },
  selected: String,
  active: { type: Array, default: () => [] },
  visited: { type: Set, required: true },
  observed: { type: Object, required: true },
  failed: String,
  failedEdges: { type: Array, default: () => [] },
  progress: Number,
  animate: Boolean,
  perspective: Number,
})
const emit = defineEmits(['select'])
const icons = { vue: PanelsTopLeft, state: Braces, server: Server, provider: Plug, database: Database }
const yard = ref(null), canvas = ref(null), width = ref(0), webgl = ref(false)
const override = ref(null)
const poses = [{ pitch: .1, yaw: -.065 }, { pitch: .27, yaw: .32 }, { pitch: .25, yaw: -.29 }]
const layout = computed(() => getBlueprintLayout(props.map, width.value))
const angles = computed(() => viewAngles(layout.value, override.value || poses[props.perspective % poses.length]))
const project = p => projectBlueprintPoint(p, layout.value, angles.value)
const nodeState = id => props.failed === id ? 'simulated' : props.observed[id] || 'not-observed'
const stateLabel = { simulated: 'Simulated fault', open: 'Open incident', monitoring: 'Monitoring' }
const stateIcon = { simulated: CircleAlert, open: CircleAlert, monitoring: Timer }
const positions = computed(() => Object.fromEntries(Object.entries(layout.value.positions).map(([id, p]) => [id, project(p)])))
const activeNodes = computed(() => new Set(props.active.flatMap(id => [props.map.edges[id].from, props.map.edges[id].to])))
const wireStyles = computed(() => Object.fromEntries(Object.entries(props.map.edges).map(([id, edge]) => {
  const active = props.active.includes(id)
  const involved = props.selected === edge.from || props.selected === edge.to
  const isReturn = edge.kind === 'return'
  const failedEdge = props.failedEdges.includes(id)
  const visited = props.visited.has(id)
  return [id, {
    active,
    opacity: active || failedEdge ? 1 : visited ? .86 : props.active.length ? .25 : involved ? .92 : .52,
    color: failedEdge ? '#f0a29c' : isReturn ? '#a5d0ed' : active ? '#f8e47f' : visited ? '#c4c291' : '#8cafa0',
  }]
})))
const fallback = computed(() => Object.entries(layout.value.paths).map(([id, path]) => {
  const points = path.map(project)
  const [x, y] = points.at(-1)
  const [px, py] = points.at(-2)
  return {
    id, points: points.map(p => p.join(',')).join(' '),
    arrow: `translate(${x} ${y}) rotate(${Math.atan2(y - py, x - px) * 180 / Math.PI})`,
    pulse: props.active.includes(id) && props.animate ? project(pointOnBlueprintPath(path, props.progress)) : null,
  }
}))
let observer, scene, sceneLayout, mounted = false, drag

function draw() {
  if (!scene || !width.value || !webgl.value) return
  if (sceneLayout !== layout.value) {
    sceneLayout = layout.value
    scene.setLayout(sceneLayout, props.map.edges)
  }
  scene.draw(angles.value, wireStyles.value, props.progress, props.animate)
}
const resize = () => { if (yard.value) width.value = Math.floor(yard.value.clientWidth) }
watch(() => props.perspective, () => { override.value = null })
watch([layout, angles, wireStyles, () => props.progress, () => props.animate], draw, { flush: 'post' })
onMounted(async () => {
  mounted = true
  observer = new ResizeObserver(resize)
  observer.observe(yard.value)
  resize()
  try {
    const { createBlueprintScene } = await import('./blueprintScene')
    if (!mounted) return
    scene = createBlueprintScene(canvas.value)
    webgl.value = true
    draw()
  } catch {
    webgl.value = false
  }
})
onBeforeUnmount(() => {
  mounted = false
  observer?.disconnect()
  scene?.dispose()
})

function startOrbit(event) {
  if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, base: override.value || poses[props.perspective % poses.length] }
  yard.value.setPointerCapture(event.pointerId)
}
function orbit(event) {
  if (!drag || drag.id !== event.pointerId) return
  override.value = {
    yaw: Math.max(-.36, Math.min(.36, drag.base.yaw + (event.clientX - drag.x) * .004)),
    pitch: Math.max(-.16, Math.min(.28, drag.base.pitch + (event.clientY - drag.y) * .003)),
  }
}
function endOrbit() { drag = null }
function contextLost(event) {
  event.preventDefault()
  webgl.value = false
}
function contextRestored() {
  if (!scene) return
  webgl.value = true
  draw()
}
</script>

<template>
  <div
    ref="yard" class="blueprint-canvas relative isolate w-full overflow-hidden"
    :data-renderer="webgl ? '3d' : '2d'"
    :style="{ height: layout.height + 'px' }"
    @pointerdown="startOrbit" @pointermove="orbit" @pointerup="endOrbit"
    @pointercancel="endOrbit" @lostpointercapture="endOrbit"
  >
    <canvas
      v-show="webgl" ref="canvas" aria-hidden="true" class="pointer-events-none absolute inset-0 size-full"
      @webglcontextlost="contextLost" @webglcontextrestored="contextRestored"
    ></canvas>
    <svg
      v-if="!webgl && width" aria-hidden="true" class="pointer-events-none absolute inset-0 size-full"
      :viewBox="`0 0 ${width} ${layout.height}`"
    >
      <g v-for="wire in fallback" :key="wire.id" :opacity="wireStyles[wire.id].opacity">
        <polyline
          :points="wire.points" fill="none" :stroke="wireStyles[wire.id].color"
          :stroke-width="wireStyles[wire.id].active ? 3 : 1.6"
          :stroke-dasharray="map.edges[wire.id].kind === 'return' ? '5 4' : undefined"
        />
        <polygon points="0,0 -11,-4.5 -11,4.5" :transform="wire.arrow" :fill="wireStyles[wire.id].color" />
        <circle v-if="wire.pulse" :cx="wire.pulse[0]" :cy="wire.pulse[1]" r="5" :fill="wireStyles[wire.id].color" />
      </g>
    </svg>
    <div aria-hidden="true" class="pointer-events-none absolute left-4 top-3 font-mono text-xs text-emerald-100/70">STOREFRONT / CHECKOUT / ORDER</div>
    <div v-if="width" role="group" aria-label="Blueprint components">
      <div
        v-for="(node, id) in map.nodes" :key="id" class="blueprint-anchor absolute"
        :style="{
          left: positions[id][0] + 'px', top: positions[id][1] + 'px', width: layout.nodeWidth + 'px',
          '--tilt-x': angles[0] * -48 + 'deg', '--tilt-y': angles[1] * 52 + 'deg',
        }"
      >
        <button
          type="button" :data-node="id" :data-kind="node.kind" :data-state="nodeState(id)"
          :data-active="activeNodes.has(id)" :aria-pressed="id === selected"
          :aria-label="[node.name, node.file.split('/').at(-1), stateLabel[nodeState(id)]].filter(Boolean).join(', ')"
          :title="node.file.split('/').at(-1)"
          class="blueprint-node grid w-full cursor-pointer items-center gap-1.5 rounded-md border px-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
          @click="emit('select', id)"
        >
          <component :is="stateIcon[nodeState(id)] || icons[node.kind]" :size="15" aria-hidden="true" />
          <span class="min-w-0">
            <span class="blueprint-name block text-xs leading-tight font-semibold">{{ node.name }}</span>
            <span class="block truncate font-mono text-[11px] text-emerald-100/75">{{ node.file.split('/').at(-1) }}</span>
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.blueprint-canvas{
  background-color:#15241f;
  background-image:radial-gradient(circle at center,#3d5c50 1px,transparent 1.4px);
  background-size:19px 19px;
  touch-action:pan-y;
}
.blueprint-node{
  --node-kind:#b4e0c6;
  grid-template-columns:15px minmax(0,1fr);
  height:61px;
  color:#e5efea;
  border-color:#537063;
  background:#23352e;
  box-shadow:0 4px 0 #101b16,0 8px 12px #0a141080;
}
.blueprint-anchor{
  transform:translate(-50%,-50%) perspective(520px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y));
}
.blueprint-name{overflow-wrap:anywhere}
.blueprint-node svg{color:var(--node-kind)}
.blueprint-node[data-kind="state"]{--node-kind:#a7cee9}
.blueprint-node[data-kind="server"]{--node-kind:#eee19b}
.blueprint-node[data-kind="provider"]{--node-kind:#e8bdab}
.blueprint-node[data-kind="database"]{--node-kind:#bfcce1}
.blueprint-node:hover,.blueprint-node[aria-pressed="true"]{border-color:var(--node-kind)}
.blueprint-node[aria-pressed="true"]{box-shadow:0 0 0 2px #15241f,0 0 0 3px var(--node-kind),0 7px 13px #0a141080}
.blueprint-node[data-active="true"]{border-color:#f8e47f}
.blueprint-node[data-state="open"],.blueprint-node[data-state="simulated"]{--node-kind:#eab0a8;border-color:#d38581;background:#402b2b}
.blueprint-node[data-state="monitoring"]{--node-kind:#f0d884;border-color:#b49b4c;background:#3a3424}
</style>
