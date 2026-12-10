<script setup>
import { ArrowUpRight } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import BlueprintPreviewCard from './BlueprintPreviewCard.vue'
import BlueprintSelect from './BlueprintSelect.vue'

const props = defineProps({ pages: { type: Array, required: true }, query: { type: String, default: '' } })
const emit = defineEmits(['open-map'])
const pageId = ref('home')
const activeWidget = ref(null)
const openedWidget = ref(null)
const relatedMapsHeading = ref(null)
const surfaceGroups = ['Storefront', 'Account', 'Admin']
const storefrontOrder = ['home', 'checkout', 'order-success', 'campaign-detail', 'meet-brand']
const priority = id => storefrontOrder.includes(id) ? storefrontOrder.indexOf(id) : storefrontOrder.length
const ordered = computed(() => [...props.pages].sort((a, b) =>
  surfaceGroups.indexOf(a.group) - surfaceGroups.indexOf(b.group)
  || priority(a.id) - priority(b.id) || a.name.localeCompare(b.name)))
const page = computed(() => ordered.value.find(entry => entry.id === pageId.value) || ordered.value[0])
const accountEntry = computed(() => ['account-sign-in', 'account-create', 'account-forgot-password', 'account-reset-password', 'account-verify-email', 'admin-login'].includes(page.value?.id))
const groups = computed(() => surfaceGroups.map(group => [group, ordered.value.filter(entry => entry.group === group)
  .map(entry => ({ id: entry.id, title: entry.name }))]).filter(([, items]) => items.length))

const areas = computed(() => {
  if (!page.value) return []
  const sidebar = page.value.sidebar
  const aside = ['aside', sidebar === 'summary' ? 'Order summary area' : 'Sidebar']
  const main = ['main', 'Main content']
  return [['header', 'Header'], ['navigation', 'Navigation'], ...(sidebar === 'summary' ? [aside, main] : [main, aside]),
    ['footer', 'Footer'], ['overlay', 'Pop-ups & alternate states'], ['optional', 'Optional sections']]
    .map(([region, label]) => ({ region, label, widgets: page.value.widgets.filter(widget =>
      region === 'optional' ? widget.hiddenByDefault : !widget.hiddenByDefault && widget.region === region) }))
    .filter(area => area.widgets.length)
})

watch([() => page.value?.id, () => props.query], () => {
  openedWidget.value = null
  const search = props.query.trim().toLowerCase()
  const matches = search ? page.value?.widgets.filter(widget =>
    [widget.title, widget.file].some(value => value.toLowerCase().includes(search))) : []
  activeWidget.value = matches?.length === 1 ? matches[0].id : null
}, { immediate: true })

function openWidget(widget) {
  activeWidget.value = widget.id
  if (widget.mapId) {
    openedWidget.value = null
    emit('open-map', widget.mapId, widget.nodeId)
    return
  }
  openedWidget.value = openedWidget.value === widget.id ? null : widget.id
}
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
          <p class="text-xs text-[#bcd4c7]">{{ page.group }} / Page preview</p>
          <h3 id="blueprint-page-layout-title" class="mt-1 text-base font-semibold">{{ page.name }}</h3>
        </div>
      </div>
      <div
        v-if="areas.length" class="layout-frame" :class="{ 'layout-entry': accountEntry }"
        :data-surface="page.group === 'Admin' ? 'admin' : 'shop'"
      >
        <div class="layout-regions" :class="{ 'layout-home': page.id === 'home' }">
          <section v-for="area in areas" :key="area.region" :class="`layout-region layout-${area.region}`" :aria-label="area.label">
            <h4 :class="['overlay', 'optional'].includes(area.region) ? 'mb-2 text-xs font-semibold' : 'sr-only'">{{ area.label }}</h4>
            <ul class="layout-cards">
              <li v-for="widget in area.widgets" :key="widget.id" class="min-w-0">
                <BlueprintPreviewCard
                  :widget="widget" :page="page" :selected="activeWidget === widget.id"
                  :aria-expanded="widget.mapId ? undefined : openedWidget === widget.id"
                  :aria-controls="openedWidget === widget.id ? `blueprint-layout-widget-${widget.id}` : undefined"
                  @click="openWidget(widget)"
                />
                <div v-if="openedWidget === widget.id" :id="`blueprint-layout-widget-${widget.id}`" class="mt-2 flex flex-wrap items-center gap-2 px-2 pb-1 text-xs">
                  <span>No individual map node</span>
                  <button v-if="page.maps.length" type="button" class="blueprint-command" @click="relatedMapsHeading?.focus()">
                    See related maps
                  </button>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </div>
      <p v-else class="rounded border border-[#50695e] p-3 text-sm text-[#c4dccf]">Widget layout not mapped yet.</p>
      <div v-if="page.maps.length" class="mt-4 grid gap-2">
        <h4 ref="relatedMapsHeading" tabindex="-1" class="text-xs font-semibold text-[#bfd8ca]">Related maps</h4>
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
  position:relative; isolation:isolate; overflow:hidden;
  border:1px solid #779586; border-radius:8px; background:#f8f5ee; color:#35443b;
}
.layout-frame[data-surface="shop"]::before {
  content:''; position:absolute; inset:0; z-index:-1; pointer-events:none;
  background:url('../../../assets/images/brand/labrador-monogram-v1.webp') repeat;
  background-size:220px; opacity:.065;
}
.layout-frame[data-surface="admin"] { background:#f1f5f2; color:#24382f; }
.layout-regions { --layout-gutter:12px; display:grid; reading-flow:grid-rows; gap:12px; padding:0 var(--layout-gutter) var(--layout-gutter); }
.layout-regions:not(:has(.layout-header)) { padding-top:var(--layout-gutter); }
.layout-region { min-width:0; }
.layout-cards { display:grid; min-width:0; gap:8px; }
.layout-header, .layout-footer { margin-inline:calc(-1 * var(--layout-gutter)); }
.layout-header .layout-cards { gap:0; }
.layout-header :deep(.preview-card:focus-visible), .layout-footer :deep(.preview-card:focus-visible) { outline-offset:-2px; }
.layout-overlay, .layout-optional { border-top:1px dashed #aab9b0; padding-top:10px; }
.layout-entry .layout-main { width:min(100%, 390px); justify-self:center; padding-block:12px; }
.layout-home .layout-main li:has(.preview-hero) { margin-inline:calc(-1 * var(--layout-gutter)); }
@container page-layout (min-width: 620px) {
  .layout-regions { --layout-gutter:18px; gap:14px; }
  .layout-regions:has(.layout-aside) { grid-template-columns:minmax(0, 2fr) minmax(0, 1fr); }
  .layout-regions:has(.layout-navigation) { grid-template-columns:minmax(0, 1fr) minmax(0, 2.4fr); }
  .layout-regions:has(.layout-navigation):has(.layout-aside) { grid-template-columns:minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1.25fr); }
  .layout-header,.layout-footer,.layout-overlay,.layout-optional { grid-column:1 / -1; }
  .layout-regions:has(.layout-aside) .layout-main { grid-column:1; grid-row:2; }
  .layout-aside { grid-column:2; grid-row:2; }
  .layout-navigation { grid-column:1; grid-row:2; }
  .layout-regions:has(.layout-navigation) .layout-main { grid-column:2; grid-row:2; }
  .layout-regions:has(.layout-navigation) .layout-aside { grid-column:3; }
}
</style>
