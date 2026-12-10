<script setup>
import { ArrowUpRight, Search } from '@lucide/vue'
import { computed, ref } from 'vue'
import { blueprintCatalogue as catalogue } from './blueprintCatalogue.js'
import BlueprintPageCoverage from './BlueprintPageCoverage.vue'
import BlueprintSelect from './BlueprintSelect.vue'

const emit = defineEmits(['open-map'])
const categories = { pages: 'Pages', services: 'Services', integrations: 'Integrations' }
const category = ref('pages')
const filter = ref('all')
const coverageOptions = [['', [
  { id: 'all', title: 'All entries' },
  { id: 'covered', title: 'Mapped' },
  { id: 'missing', title: 'Not mapped' },
]]]
const query = ref('')
const mappedCount = computed(() => catalogue[category.value].filter(entry => entry.maps.length).length)
const filtered = computed(() => {
  const search = query.value.toLowerCase().trim()
  return catalogue[category.value].filter(entry =>
    (filter.value === 'all' || (filter.value === 'covered') === !!entry.maps.length)
    && (!search || [entry.name, entry.path, entry.group,
      ...(entry.widgets || []).flatMap(widget => [widget.title, widget.file]),
    ].some(value => value.toLowerCase().includes(search))))
})
</script>

<template>
  <section aria-labelledby="blueprint-coverage-title" class="border-t border-emerald-100/15 px-3 py-4 sm:px-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="blueprint-coverage-title">Blueprint coverage</h2>
        <p class="mt-1 text-xs text-emerald-100/75">Project source inventory. Not a live health or configuration check.</p>
      </div>
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Coverage category">
        <button
          v-for="(label, key) in categories" :key="key" type="button" class="blueprint-command"
          :aria-pressed="category === key" @click="category = key"
        >{{ label }} <span class="tabular-nums text-xs text-emerald-100/75">{{ catalogue[key].length }}</span></button>
      </div>
    </header>
    <div class="my-4 flex flex-wrap gap-2">
      <div class="grid min-w-0 grow gap-1 text-xs sm:max-w-xs">
        <label for="blueprint-coverage-search" class="font-semibold">Search coverage</label>
        <div class="blueprint-coverage-search flex min-h-11 items-center gap-2 rounded-md border border-[#50695e] bg-[#22342d] px-2">
          <Search :size="16" aria-hidden="true" />
          <input id="blueprint-coverage-search" v-model="query" type="search" class="w-full min-w-0 bg-transparent text-sm text-[#eff5f1]">
        </div>
      </div>
      <BlueprintSelect id="blueprint-coverage-filter" v-model="filter" label="Coverage" :groups="coverageOptions" class="w-32" />
    </div>
    <p role="status" class="mb-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-emerald-100/75">
      <span>{{ filtered.length }} of {{ catalogue[category].length }} {{ categories[category].toLowerCase() }} shown</span>
      <span>{{ mappedCount }} {{ category === 'pages' ? 'pages mapped' : 'mapped' }} / {{ catalogue[category].length - mappedCount }} not mapped</span>
    </p>
    <BlueprintPageCoverage v-if="category === 'pages' && filtered.length" :pages="filtered" :query="query" @open-map="(...args) => emit('open-map', ...args)" />
    <ul v-else-if="filtered.length" class="divide-y divide-emerald-100/15 border-y border-emerald-100/15">
      <li v-for="entry in filtered" :key="entry.id" class="grid gap-2 py-3 sm:grid-cols-2 sm:items-start">
        <div class="min-w-0">
          <strong class="block text-sm break-all">{{ entry.name }}</strong>
          <span class="text-xs text-emerald-100/75">{{ entry.group }}</span>
          <code class="ml-2 font-mono text-xs break-all text-emerald-100/85">{{ entry.path }}</code>
        </div>
        <div v-if="entry.maps.length" class="flex flex-wrap gap-1.5">
          <button
            v-for="map in entry.maps" :key="map.id" type="button" class="blueprint-command"
            @click="emit('open-map', map.id)"
          >{{ map.title }} <ArrowUpRight :size="14" aria-hidden="true" /></button>
        </div>
        <span v-else class="py-1 text-xs text-emerald-100/65">Not mapped</span>
      </li>
    </ul>
    <p v-else class="py-3 text-sm text-emerald-100/75">No entries match these filters.</p>
  </section>
</template>

<style scoped>
.blueprint-workspace .blueprint-coverage-search input[type="search"] {
  min-height:36px; padding:0; border:0; background:transparent; color:#eff5f1;
}
</style>
