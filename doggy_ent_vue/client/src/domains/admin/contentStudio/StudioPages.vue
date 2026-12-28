<script setup>
import { computed, ref } from 'vue'
import { ChevronDown, Search, X } from '@lucide/vue'
import { pages } from './catalog.js'
import { countItems, isEssential } from './studioModel.js'
const props = defineProps({ page: Object, records: Object })
const emit = defineEmits(['choose'])
const menu = ref()
const filter = ref('')
const matches = computed(() => Object.entries(Object.groupBy(pages.filter(page =>
  [page.title, page.path, page.group, ...page.items.flatMap(item => [item.title, item.section])]
    .some(label => label.toLowerCase().includes(filter.value.trim().toLowerCase())),
), page => page.group)))
function progress(page) {
  const counts = countItems(page.items, props.records)
  return [page.items.some(isEssential) && 'Launch', counts.changes && counts.changes + ' edits', counts.submitted && counts.submitted + ' in review',
    counts.approved + '/' + page.items.length + ' approved'].filter(Boolean).join(' · ')
}
</script>

<template>
  <button class="admin-button max-w-full text-left" aria-haspopup="dialog" @click="menu.showModal()">
    <span class="truncate">{{ page.title }}</span><ChevronDown :size="16" class="shrink-0" />
  </button>
  <dialog ref="menu" aria-labelledby="pages-title" @close="filter=''" class="m-auto w-[min(92vw,680px)] rounded-lg bg-white text-inherit shadow-xl backdrop:bg-black/40">
    <div class="sticky top-0 grid gap-4 border-b border-[#dce5df] bg-white p-5">
      <div class="flex items-center justify-between">
        <h2 id="pages-title">Pages &amp; collections</h2>
        <button class="admin-icon-button" aria-label="Close pages" title="Close" @click="menu.close()"><X :size="18" /></button>
      </div>
      <div class="flex items-center gap-2"><Search :size="18" /><input v-model="filter" type="search" aria-label="Find a page, section or item" placeholder="Find a page, section or item" autofocus /></div>
    </div>
    <div class="grid max-h-[62dvh] gap-4 overflow-y-auto p-5">
      <p v-if="!matches.length">No matching pages.</p>
      <section v-for="[group, rows] in matches" :key="group">
        <p class="admin-muted mb-1 font-semibold uppercase">{{ group }}</p>
        <button v-for="row in rows" :key="row.id" class="flex w-full flex-wrap items-center justify-between gap-2 rounded px-3 py-2.5 text-left hover:bg-[#eaf4ee]"
          :aria-current="row.id === page.id ? 'page' : undefined" :class="{ 'bg-[#eaf4ee] text-[#176448]': row.id === page.id }"
          @click="menu.close(); emit('choose', row.id)">
          <strong class="font-medium">{{ row.title }}</strong>
          <span class="text-xs tabular-nums">{{ progress(row) }}</span>
        </button>
      </section>
    </div>
  </dialog>
</template>
