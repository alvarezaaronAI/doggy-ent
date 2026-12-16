<script setup>
import { computed, ref, watch } from 'vue'
import { Menu, PawPrint, ShoppingBag, UserRound } from '@lucide/vue'
import { bySection, forDevice } from './studioModel.js'
import { sampleImage } from './studioImages.js'

const props = defineProps({
  page: Object, selected: Object, records: Object, images: Object, device: String, drafts: Boolean,
})
const emit = defineEmits(['pick', 'page'])
const canvas = ref()
const sections = computed(() => bySection(props.page.items.filter(item => forDevice(item, props.device))))
const hero = computed(() => sections.value.find(([label]) => label === 'Hero')?.[1])
const caption = item => props.drafts && props.records[item.id]?.text || item.sample
const photo = item => props.drafts && props.images[item.id] || sampleImage(item)
const cover = key => photo({ id: 'product-' + key + '.cover', sample: 'products/' + key + '.webp' })
const shared = (id, sample) => caption({ id, sample })
const keyOf = item => item.id.slice(props.page.id.length + 1)
const firstCopy = items => items.filter(item => item.kind === 'text' && !/alt|caption|action|button|cta|photo-label|eyebrow/.test(keyOf(item))).slice(0, 2)
const field = (name, fallback) => {
  const item = hero.value.find(row => keyOf(row) === name)
  return item ? caption(item) : fallback
}

watch(() => props.selected, item => {
  if (!canvas.value || !item) return
  const region = [...canvas.value.querySelectorAll('[data-section]')].find(el => el.dataset.section === item.section)
  if (region) canvas.value.scrollTop = Math.max(0, region.offsetTop - canvas.value.offsetTop - 54)
}, { flush: 'post' })
</script>

<template>
  <div ref="canvas" class="studio-canvas overflow-y-auto bg-[#e9eeeb] p-3 sm:p-5" tabindex="0" aria-label="Scrollable template preview">
    <div class="mx-auto overflow-hidden rounded-md bg-white text-[#28362f] shadow-sm" :class="{ 'max-w-[338px]': device === 'mobile' }">
      <div class="bg-[#edf1fa] px-2 py-1.5 text-center text-[11px] font-medium text-[#2f57b7]">{{ shared('identity.announcement.message', 'Good treats. Good company.') }}</div>
      <button class="flex w-full items-center justify-between gap-2 bg-white px-4 py-3 text-left" @click="emit('page', 'identity')" title="Open logos and navigation">
        <span class="flex items-center gap-2 font-bold">
          <img v-if="drafts && images['identity.mark']" class="size-8 shrink-0 object-contain" :src="images['identity.mark']" alt="" />
          <span v-else class="grid size-8 shrink-0 place-items-center rounded-full border-2 border-[#2f57b7] bg-[#f2de5c]"><PawPrint :size="18" /></span>
          {{ shared('identity.header.name', 'Chase & Evie Co.') }}
        </span>
        <span class="flex shrink-0 gap-3"><UserRound :size="16" /><ShoppingBag :size="16" /><Menu :size="16" /></span>
      </button>
      <template v-for="([label, items], i) in sections" :key="label">
        <button v-if="label === 'Hero'" class="region relative isolate flex w-full flex-col items-start justify-center gap-2 overflow-hidden bg-[#344839] px-5 py-8 text-left text-white sm:px-7"
          :class="device === 'mobile' ? 'min-h-[252px]' : 'min-h-[228px]'"
          :data-section="label" :aria-pressed="label === selected?.section" aria-label="Select hero" @click="emit('pick', items[0])">
          <img v-if="items.some(item => item.kind === 'image')" :src="photo(items.find(item => item.kind === 'image'))" alt="" class="absolute inset-0 -z-20 h-full w-full object-cover object-[center_34%]" />
          <span class="absolute inset-0 -z-10 bg-black/40"></span>
          <span class="text-[13px] font-medium">{{ field('hero.eyebrow', page.title) }}</span>
          <strong class="max-w-[24ch] text-2xl leading-tight">{{ field('title', field('hero.title', page.title)) }}</strong>
          <span class="max-w-[44ch] text-[13px]">{{ field('hero.description', field('hero.intro', '')) }}</span>
          <span class="mt-1 flex flex-wrap gap-2 text-xs font-bold">
            <span class="rounded bg-[#f2de5c] px-3 py-2 text-[#6a3c2b]">{{ field('hero.cta', field('hero.action', 'Shop the treats')) }} &rarr;</span>
            <span v-if="page.id === 'home'" class="rounded border border-white/80 bg-black/20 px-3 py-2">{{ field('hero.story-action', 'Meet Chase & Evie') }} &rarr;</span>
          </span>
        </button>
        <div v-else-if="label === 'Brand marks'" :data-section="label" class="grid gap-3 bg-[#fdf8ee] p-4" :class="device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'">
          <button v-for="item in items" :key="item.id" class="region grid place-items-center gap-2 rounded-md border border-[#e2dccc] bg-white p-4 text-xs font-semibold"
            :aria-pressed="selected?.id === item.id" @click="emit('pick', item)">
            <img v-if="(drafts && images[item.id]) || item.sample !== 'logo'" :src="photo(item)" class="h-16 w-full object-contain" alt="" />
            <span v-else-if="item.id === 'identity.wordmark'" class="grid h-16 place-items-center text-base font-bold">Chase &amp; Evie Co.</span>
            <span v-else class="grid h-16 place-items-center">
              <span class="grid place-items-center rounded-full border-2 border-[#2f57b7] bg-[#f2de5c]" :class="item.id === 'identity.favicon' ? 'size-7' : 'size-14'">
                <PawPrint :size="item.id === 'identity.favicon' ? 16 : 32" />
              </span>
            </span>
            {{ item.title }}
          </button>
        </div>
        <template v-else>
          <button class="region grid w-full items-center gap-4 px-5 py-5 text-left" :data-section="label"
            :aria-pressed="label === selected?.section"
            :class="[i % 2 ? 'bg-[#fdf8ee]' : 'bg-white', device !== 'mobile' && (items.some(item => item.kind === 'image') || label === 'Featured treat') ? 'grid-cols-[40%_1fr]' : '']"
            @click="emit('pick', items[0])">
            <span v-if="label === 'Featured treat'" class="grid place-items-center rounded bg-white">
              <img :src="cover('chicken')" alt="Chicken sample package" class="h-40 w-full object-contain" />
            </span>
            <span v-else-if="items.some(item => item.kind === 'image')" class="flex flex-wrap justify-center gap-1">
              <img v-for="item in items.filter(row => row.kind === 'image')" :key="item.id" :src="photo(item)" :alt="item.title" loading="lazy"
                class="max-h-48 min-w-0 rounded" :class="page.id === 'identity' || page.id.startsWith('product-') ? 'h-28 flex-1 basis-20 object-contain' : 'w-full object-cover'"
                @click.stop="emit('pick', item)" />
            </span>
            <span class="grid min-w-0 gap-1.5">
              <span class="text-xs font-semibold text-[#2f57b7]">{{ label }}</span>
              <strong class="line-clamp-3 text-base leading-tight text-[#6a3c2b]">{{ label === 'Featured treat' ? shared('product-chicken.name', 'Chicken Breast Jerky') : (firstCopy(items)[0] && caption(firstCopy(items)[0]) || items[0].title) }}</strong>
              <span v-if="firstCopy(items)[1] && label !== 'Featured treat'" class="line-clamp-3 text-[13px] leading-relaxed">{{ caption(firstCopy(items)[1]) }}</span>
              <span v-if="selected?.section === label && selected.kind === 'text' && !firstCopy(items).includes(selected)" class="line-clamp-4 border-l-2 border-[#2f57b7] pl-2 text-[13px]">{{ caption(selected) || selected.title }}</span>
              <span v-if="label === 'Featured treat'" class="mt-1 text-xs font-medium">6 oz &nbsp; / &nbsp; 18 oz</span>
            </span>
          </button>
          <div v-if="label === 'Treat collection'" class="grid gap-3 p-4 pt-0" :class="device === 'mobile' ? 'grid-cols-2' : 'grid-cols-3'">
            <button v-for="key in ['chicken','beef','lamb']" :key="key" class="border-b border-[#e7dece] p-1 text-xs font-medium capitalize" @click="emit('page', 'product-' + key)">
              <img class="h-28 w-full object-contain" alt="" :src="cover(key)" />{{ key }}
            </button>
          </div>
        </template>
      </template>
      <button class="w-full bg-[#f3e8d2] p-6 text-center font-semibold text-[#6a3c2b]" @click="emit('page', 'identity')">{{ shared('identity.footer.name', 'Chase & Evie Co.') }} &middot; Footer</button>
    </div>
  </div>
</template>

<style scoped>
.studio-canvas { max-height: min(76dvh, 840px); overflow-wrap: anywhere; }
.region:hover, .region[aria-pressed=true] { outline: 3px solid #2f57b7; outline-offset: -3px; }
.region[aria-pressed=true] { box-shadow: inset 0 0 0 5px white; }
@media (max-width: 899px) { .studio-canvas { max-height: 44dvh; } }
</style>
