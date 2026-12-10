<script setup>
import { ArrowUpRight, ChevronDown, Layers2, PanelTop } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import BlueprintSelect from './BlueprintSelect.vue'

const props = defineProps({ pages: { type: Array, required: true }, query: { type: String, default: '' } })
const emit = defineEmits(['open-map'])
const pageId = ref('home')
const activeWidget = ref(null)
const surfaceGroups = ['Storefront', 'Account', 'Admin']
const storefrontOrder = ['home', 'checkout', 'order-success', 'campaign-detail', 'meet-brand']
const priority = id => storefrontOrder.includes(id) ? storefrontOrder.indexOf(id) : storefrontOrder.length
const ordered = computed(() => [...props.pages].sort((a, b) =>
  surfaceGroups.indexOf(a.group) - surfaceGroups.indexOf(b.group)
  || priority(a.id) - priority(b.id) || a.name.localeCompare(b.name)))
const page = computed(() => ordered.value.find(entry => entry.id === pageId.value) || ordered.value[0])
const groups = computed(() => surfaceGroups.map(group => [group, ordered.value.filter(entry => entry.group === group)
  .map(entry => ({ id: entry.id, title: entry.name }))]).filter(([, items]) => items.length))

const areas = computed(() => {
  if (!page.value) return []
  const sidebar = page.value.sidebar
  const aside = ['aside', sidebar === 'summary' ? 'Order summary area' : 'Sidebar']
  const main = ['main', 'Main content']
  return [['header', 'Header'], ['navigation', 'Navigation'], ...(sidebar === 'summary' ? [aside, main] : [main, aside]),
    ['footer', 'Footer'], ['overlay', 'Dialogs & alternate states']]
    .map(([region, label]) => ({ region, label, widgets: page.value.widgets.filter(widget => widget.region === region) }))
    .filter(area => area.widgets.length)
})

watch([() => page.value?.id, () => props.query], () => {
  const search = props.query.trim().toLowerCase()
  const matches = search ? page.value?.widgets.filter(widget =>
    [widget.title, widget.file].some(value => value.toLowerCase().includes(search))) : []
  activeWidget.value = matches?.length === 1 ? matches[0].id : null
}, { immediate: true })

function filename(file) { return file.split('/').at(-1) }
</script>

<template>
  <div v-if="page" class="min-w-0 border-t border-emerald-100/15 pt-3">
    <BlueprintSelect
      id="blueprint-coverage-page" :model-value="page.id" label="Page" :groups="groups" class="sm:max-w-sm"
      @update:model-value="pageId = $event"
    />
    <section class="mt-4 min-w-0" aria-labelledby="blueprint-page-layout-title">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div class="min-w-0">
          <p class="text-xs text-[#bcd4c7]">{{ page.group }} / Page layout</p>
          <h3 id="blueprint-page-layout-title" class="mt-1 text-base font-semibold">{{ page.name }}</h3>
        </div>
        <code class="break-all text-xs text-[#bcd4c7]">{{ page.path }}</code>
      </div>
      <div v-if="areas.length" class="layout-frame">
        <p class="mb-3 flex items-center gap-2 text-xs font-semibold text-[#c4dccf]">
          <PanelTop :size="15" aria-hidden="true" />
          {{ page.id === 'home' ? 'Default section order' : 'Source layout' }}
        </p>
        <div class="layout-regions">
          <section v-for="area in areas" :key="area.region" :class="`layout-region layout-${area.region}`" :aria-label="area.label">
            <h4 class="mb-1.5 text-xs font-semibold text-[#bfd8ca]">{{ area.label }}</h4>
            <ul class="grid min-w-0 gap-2">
              <li v-for="widget in area.widgets" :key="widget.id" class="min-w-0">
                <button
                  type="button" class="layout-widget" :aria-expanded="activeWidget === widget.id"
                  :aria-controls="activeWidget === widget.id ? `blueprint-layout-widget-${widget.id}` : undefined"
                  @click="activeWidget = activeWidget === widget.id ? null : widget.id"
                >
                  <Layers2 :size="16" class="mt-0.5" aria-hidden="true" />
                  <span class="min-w-0">
                    <strong class="block break-words text-sm">{{ widget.title }}</strong>
                    <code class="block break-all text-xs text-[#bdd4c8]">{{ filename(widget.file) }}</code>
                  </span>
                  <ChevronDown :size="15" :class="{ 'rotate-180': activeWidget === widget.id }" aria-hidden="true" />
                </button>
                <div v-if="activeWidget === widget.id" :id="`blueprint-layout-widget-${widget.id}`" class="grid gap-2 border-l border-[#779586] px-3 pb-1 pt-2 text-xs">
                  <p class="leading-relaxed text-[#e5efea]">{{ widget.description }}</p>
                  <code class="break-all text-[#bdd4c8]">{{ widget.file }}</code>
                  <p v-if="widget.condition || area.region === 'overlay'" class="text-[#c9dece]">
                    {{ widget.condition || 'Shown conditionally' }}
                  </p>
                  <button
                    v-if="widget.mapId" type="button" class="blueprint-command justify-self-start"
                    @click="emit('open-map', widget.mapId, widget.nodeId)"
                  >Open in map <ArrowUpRight :size="14" aria-hidden="true" /></button>
                  <span v-else class="text-[#c9dece]">Not mapped as a separate node</span>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </div>
      <p v-else class="rounded border border-[#50695e] p-3 text-sm text-[#c4dccf]">Widget layout not mapped yet.</p>
      <div v-if="page.maps.length" class="mt-4 grid gap-2">
        <p class="text-xs font-semibold text-[#bfd8ca]">Related maps</p>
        <div class="flex flex-wrap gap-1.5">
          <button v-for="map in page.maps" :key="map.id" type="button" class="blueprint-command" @click="emit('open-map', map.id)">
            {{ map.title }} <ArrowUpRight :size="14" class="shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.layout-frame {
  container: page-layout / inline-size;
  border:1px solid #4b6659; border-radius:8px; padding:clamp(10px, 2%, 20px);
  background-color:#15231d;
  background-image:radial-gradient(#365146 1px, transparent 1px);
  background-size:16px 16px;
}
.layout-regions { display:grid; gap:12px; }
.layout-region { min-width:0; }
.layout-overlay { border-top:1px dashed #57776a; padding-top:12px; }
.layout-widget {
  display:grid; grid-template-columns:16px minmax(0,1fr) 15px; align-items:start;
  gap:8px; width:100%; min-height:55px; padding:8px 10px;
  border:1px solid #537366; border-radius:6px; background:#22372e;
  color:#eff5f1; text-align:start; cursor:pointer;
}
.layout-widget:hover, .layout-widget[aria-expanded="true"] { background:#304a3d; border-color:#add5be; }
@container page-layout (min-width: 620px) {
  .layout-regions:has(.layout-aside) { grid-template-columns:minmax(0, 2fr) minmax(0, 1fr); }
  .layout-regions:has(.layout-navigation) { grid-template-columns:minmax(0, 1fr) minmax(0, 2.4fr); }
  .layout-regions:has(.layout-navigation):has(.layout-aside) { grid-template-columns:minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1.25fr); }
  .layout-header,.layout-footer,.layout-overlay { grid-column:1 / -1; }
  .layout-regions:has(.layout-aside) .layout-main { grid-column:1; grid-row:2; }
  .layout-aside { grid-column:2; grid-row:2; }
  .layout-navigation { grid-column:1; grid-row:2; }
  .layout-regions:has(.layout-navigation) .layout-main { grid-column:2; grid-row:2; }
  .layout-regions:has(.layout-navigation) .layout-aside { grid-column:3; }
}
</style>
