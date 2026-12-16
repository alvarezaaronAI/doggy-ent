<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { Check, ChevronDown, Circle, CircleCheck, Clock, Download, FileText, LogOut, MessageCircle, Monitor, Palette, RefreshCw, Smartphone } from '@lucide/vue'
import { pages } from './catalog.js'
import { studioApi } from './studio.api.js'
import { bySection, countItems, findTasks, forDevice, handoff, isEssential, sizeLabel, stateLabels, stateOf } from './studioModel.js'
import { download, sampleImage, useStudioImages } from './studioImages.js'
import StudioEditor from './StudioEditor.vue'
import StudioInvite from './StudioInvite.vue'
import StudioPages from './StudioPages.vue'
import StudioPreview from './StudioPreview.vue'

const props = defineProps({ partner: Object })
const emit = defineEmits(['leave'])
const api = props.partner?.api || studioApi()
const page = shallowRef(pages[0])
const selected = shallowRef(null)
const section = ref(page.value.items[0].section)
const device = ref('desktop')
const drafts = ref(true)
const query = ref('')
const filter = ref('')
const busy = ref(false)
const dirty = ref(false)
const error = ref('')
const message = ref('')
const loaded = ref(false)
const expires = ref(null)
const list = ref()
const records = shallowRef({})
const all = pages.flatMap(row => row.items)
const essentials = ref(true)
const active = items => essentials.value ? items.filter(isEssential) : items
const counts = computed(() => countItems(active(all), records.value))
const current = computed(() => active(page.value.items))
const here = computed(() => countItems(current.value, records.value))
const results = computed(() => bySection(findTasks(current.value, records.value, filter.value, query.value)))
const { images, failed } = useStudioImages(page, records, api)
const icons = { needed: Circle, submitted: Clock, approved: CircleCheck, changes: MessageCircle }
const colors = { needed: '#617469', submitted: '#2f57b7', approved: '#176448', changes: '#995019' }
const status = item => stateOf(item, records.value)
const highlighted = computed(() => selected.value || page.value.items.find(item => item.section === section.value && forDevice(item, device.value)))

function confirmLeave() {
  return !busy.value && (!dirty.value || window.confirm('Discard the unsent changes to this item?'))
}
function beforeUnload(event) {
  if (dirty.value || busy.value) {
    event.preventDefault()
    event.returnValue = true
  }
}
onBeforeRouteLeave(confirmLeave)
onMounted(() => {
  window.addEventListener('beforeunload', beforeUnload)
  if (props.partner) show(props.partner.snapshot)
  else refresh()
})
onUnmounted(() => window.removeEventListener('beforeunload', beforeUnload))

function show(snapshot) {
  records.value = Object.fromEntries(snapshot.items.map(item => [item.id, item]))
  expires.value = snapshot.inviteExpiresAt
  loaded.value = true
}

async function refresh(action) {
  if (!action && !confirmLeave()) return
  dirty.value = false
  busy.value = true
  error.value = message.value = ''
  selected.value = null
  try {
    show(await api.list())
    if (action) {
      message.value = { submit: 'Submitted for review.', approved: 'Approved. The shop is unchanged.', changes: 'Edits requested.' }[action]
      drafts.value = true
    }
  } catch (e) {
    error.value = (action ? 'Saved, but the list could not refresh. ' : '') + e.message
    loaded.value = false
    records.value = {}
  } finally {
    busy.value = false
  }
}

function closeEditor() {
  if (!confirmLeave()) return false
  dirty.value = false
  message.value = ''
  selected.value = null
  return true
}
function choosePage(id) {
  const next = pages.find(p => p.id === id)
  if (!next || !closeEditor()) return
  page.value = next
  if (!next.items.some(isEssential)) essentials.value = false
  query.value = filter.value = ''
  section.value = current.value[0].section
  list.value.scrollTop = 0
}
function scope(launch) {
  if (!closeEditor()) return
  essentials.value = launch
  choosePage(current.value.length ? page.value.id : 'home')
}
function chooseSection(label) {
  if (!closeEditor()) return
  section.value = section.value === label ? '' : label
}
function pick(item, fromPreview = false) {
  const toggle = !fromPreview && selected.value?.id === item.id
  if (!closeEditor() || toggle) return
  if (fromPreview) {
    filter.value = query.value = ''
    if (!isEssential(item)) essentials.value = false
  }
  section.value = item.section
  selected.value = item
  if (!forDevice(item, device.value)) device.value = item.device
  nextTick(() => {
    const row = list.value?.querySelector('[aria-expanded="true"][data-task]')
    if (row) {
      list.value.scrollTop += row.getBoundingClientRect().top - list.value.getBoundingClientRect().top
      if (fromPreview && window.innerWidth < 900) row.scrollIntoView({ block: 'start' })
    }
  })
}
function changeFilter(key, event) {
  const field = key === 'search' ? query : filter
  if (!closeEditor()) { event.target.value = field.value; return }
  field.value = event.target.value
  section.value = results.value[0]?.[0] || ''
  list.value.scrollTop = 0
}
function exportList() {
  download(new Blob([JSON.stringify(handoff(pages, records.value), null, 2)], { type: 'application/json' }), 'approved-content.json')
}
</script>

<template>
  <div class="admin-page studio">
    <header class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="mb-1 text-xs font-medium text-[#52675c]">{{ partner ? 'Partner workspace' : 'Catalog & website' }}</p>
        <h1>Content Studio</h1>
        <p class="mt-1 text-sm text-[#52675c]">Private drafts · Nothing publishes to the shop here.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <template v-if="!partner && loaded">
          <StudioInvite :api="api" :expires="expires" @expiry="expires = $event" />
          <button v-if="Object.values(records).some(row => row.status === 'approved')" class="admin-button" @click="exportList"><Download :size="16" />Approved list</button>
        </template>
        <button class="admin-icon-button" title="Refresh checklist" aria-label="Refresh checklist" :disabled="busy" @click="refresh()"><RefreshCw :size="16" /></button>
        <button v-if="partner" class="admin-button" @click="confirmLeave() && emit('leave')"><LogOut :size="16" />Exit</button>
      </div>
    </header>
    <p v-if="error" role="alert" class="admin-alert admin-alert-error">{{ error }}</p>
    <p v-if="!loaded && busy" role="status">Loading checklist…</p>
    <template v-if="loaded">
      <div class="flex flex-wrap items-center justify-between gap-3 border-y border-[#dce5df] py-3">
        <div class="flex min-w-0 flex-wrap gap-2">
          <StudioPages :page="page" :records="records" @choose="choosePage" />
          <button v-if="page.id !== 'identity'" class="admin-button" @click="choosePage('identity')"><Palette :size="16" />Logos &amp; identity</button>
          <div class="flex max-w-full" aria-label="Checklist scope" role="group">
            <button class="admin-button rounded-r-none! px-3!" :class="{ 'admin-primary': essentials }" :aria-pressed="essentials" @click="scope(true)">Launch essentials</button>
            <button class="admin-button rounded-l-none! px-3!" :class="{ 'admin-primary': !essentials }" :aria-pressed="!essentials" @click="scope(false)">Full inventory</button>
          </div>
        </div>
        <div class="flex min-w-0 flex-col gap-1.5 text-xs tabular-nums">
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            <strong>{{ essentials ? 'Launch' : 'All pages' }}</strong>
            <span v-for="(label, key) in stateLabels" :key="key" :style="{ color: colors[key] }">{{ counts[key] }} {{ !essentials && key === 'needed' ? 'unchanged' : label.toLowerCase() }}</span>
          </div>
          <div class="flex h-1.5 overflow-hidden rounded bg-[#dce5df]">
            <span v-for="key in ['approved','submitted','changes']" :key="key" :style="{ background: colors[key], width: counts[key] / active(all).length * 100 + '%' }"></span>
          </div>
        </div>
      </div>
      <div class="studio-grid mt-4 grid min-w-0 overflow-hidden rounded-lg border border-[#cfdad3] bg-white">
        <section class="min-w-0 bg-[#e9eeeb]">
          <div class="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-[#dce5df] bg-white px-3 py-2">
            <div class="flex flex-wrap items-center gap-1">
              <button v-for="size in ['desktop','mobile']" :key="size" class="admin-icon-button" :title="size + ' preview'" :aria-label="size + ' preview'"
                :class="{ 'admin-primary': device === size }" :aria-pressed="device === size" @click="device = size">
                <component :is="size === 'desktop' ? Monitor : Smartphone" :size="17" />
              </button>
              <span class="ml-2 text-xs text-[#52675c]">Page reference</span>
            </div>
            <label class="flex items-center gap-2"><input v-model="drafts" type="checkbox" />Show drafts</label>
          </div>
          <StudioPreview :key="page.id" :page="page" :selected="highlighted" :device="device" :records="records" :images="images" :drafts="drafts"
            @pick="pick($event, true)" @page="choosePage" />
          <p v-if="failed" class="p-3 text-sm text-red-800" role="alert">A draft image could not load. Refresh before reviewing.</p>
        </section>
        <section class="min-w-0 border-[#dce5df] min-[900px]:border-l">
          <div class="flex min-h-16 items-center justify-between gap-2 px-4">
            <h2>Page checklist</h2>
            <span class="flex items-center gap-1 text-xs font-medium text-[#176448]"><Check :size="15" />{{ here.approved }} of {{ current.length }} approved</span>
          </div>
          <div class="grid grid-cols-[minmax(0,1fr)_minmax(110px,38%)] gap-2 border-b border-[#dce5df] px-3 pb-3">
            <input :value="query" type="search" placeholder="Find an item" aria-label="Search this page" @input="changeFilter('search', $event)" />
            <select :value="filter" aria-label="Filter checklist" @change="changeFilter('status', $event)">
              <option value="">All items</option>
              <option v-for="(label, key) in stateLabels" :key="key" :value="key">{{ !essentials && key === 'needed' ? 'Unchanged' : label }} ({{ here[key] }})</option>
            </select>
          </div>
          <p v-if="message" role="status" class="bg-[#eaf4ee] px-4 py-2 text-xs font-medium text-[#176448]">{{ message }}</p>
          <div ref="list" class="studio-list overflow-y-auto">
            <p v-if="!results.length" class="p-5 text-[#52675c]">No items match these filters.</p>
            <div v-for="[label, items] in results" :key="label">
              <button class="flex min-h-11 w-full items-center gap-2 border-b border-[#dce5df] bg-[#f7f9f8] px-4 py-2 text-left text-[13px] font-semibold"
                :aria-expanded="section === label" @click="chooseSection(label)">
                <ChevronDown :size="16" class="shrink-0" :class="{ '-rotate-90': section !== label }" />
                <span>{{ label }}</span><span class="ml-auto text-xs font-normal tabular-nums text-[#52675c]">{{ countItems(items, records).approved }}/{{ items.length }}</span>
              </button>
              <template v-if="section === label">
                <div v-for="item in items" :key="item.id">
                  <button data-task class="flex w-full items-center gap-3 border-b border-[#e3ebe6] px-4 py-3 text-left hover:bg-[#f5faf7]"
                    :class="{ 'bg-[#eaf4ee]': item.id === selected?.id }" :aria-expanded="item.id === selected?.id" @click="pick(item)">
                    <img v-if="item.kind === 'image'" class="h-10 w-12 shrink-0 rounded bg-[#f7f9f8] object-cover" :src="images[item.id] || sampleImage(item)" alt="" />
                    <span v-else class="grid h-10 w-12 shrink-0 place-items-center rounded bg-[#f4f6f5]"><FileText :size="17" /></span>
                    <span class="min-w-0 flex-1">
                      <strong class="block text-[13px] font-semibold">{{ item.title }}</strong>
                      <span class="mt-0.5 block text-xs text-[#52675c]" :class="{ truncate: item.kind === 'text' }">{{ item.kind === 'image' ? sizeLabel(item) : records[item.id]?.text || item.sample || 'Text needed' }}</span>
                    </span>
                    <component :is="icons[status(item)]" class="shrink-0" :size="17" :color="colors[status(item)]" />
                    <span class="sr-only">{{ stateLabels[status(item)] }}</span>
                  </button>
                  <StudioEditor v-if="item.id === selected?.id" :item="item" :record="records[item.id]" :image="images[item.id]" :api="api" :busy="busy"
                    @saving="busy = $event" @saved="refresh" @dirty="dirty = $event" />
                </div>
              </template>
            </div>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.studio { overflow-wrap: anywhere; }
.studio-list { max-height: min(calc(76dvh - 52px), 788px); }
@media (min-width: 900px) {
  .studio-grid { grid-template-columns: minmax(0, 1fr) minmax(365px, 38%); }
}
@media (max-width: 899px) { .studio-list { max-height: none; } }
</style>
