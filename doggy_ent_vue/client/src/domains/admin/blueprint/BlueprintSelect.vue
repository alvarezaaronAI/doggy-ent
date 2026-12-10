<script setup>
import { Check, ChevronDown } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  groups: { type: Array, required: true },
})
const value = defineModel({ type: String, required: true })
const root = ref(null)
const trigger = ref(null)
const menu = ref(null)
const open = ref(false)
const options = computed(() => props.groups.flatMap(([, items]) => items))
const current = computed(() => options.value.find(option => option.id === value.value))
let typed = ''
let typedAt = 0

function focusTrigger() {
  trigger.value?.focus({ preventScroll: true })
}
defineExpose({ focus: focusTrigger })

function close(restore = false) {
  open.value = false
  typed = ''
  if (restore) focusTrigger()
}

function focusOption(index) {
  const panel = menu.value
  const option = panel?.querySelectorAll('[role="option"]')[index]
  if (!option) return
  option.focus({ preventScroll: true })
  const list = panel.getBoundingClientRect()
  const item = option.getBoundingClientRect()
  if (item.top < list.top) panel.scrollTop += item.top - list.top
  else if (item.bottom > list.bottom) panel.scrollTop += item.bottom - list.bottom
}

async function show(direction = 1) {
  if (open.value || !options.value.length) return
  open.value = true
  const selected = options.value.indexOf(current.value)
  await nextTick()
  focusOption(selected >= 0 ? selected : direction === 1 ? 0 : options.value.length - 1)
}

function select(option) {
  value.value = option.id
  close(true)
}

function navigate(event) {
  const items = options.value
  const index = items.findIndex(option => option.id === event.target.dataset.option)
  switch (event.key) {
    case 'Escape': event.stopPropagation(); close(true); break
    case 'ArrowDown': focusOption(Math.min(index + 1, items.length - 1)); break
    case 'ArrowUp': focusOption(Math.max(index - 1, 0)); break
    case 'Home': focusOption(0); break
    case 'End': focusOption(items.length - 1); break
    default: {
      if (event.key.length !== 1 || event.key === ' ' || event.altKey || event.ctrlKey || event.metaKey) return
      const time = Date.now()
      typed = (time - typedAt < 650 ? typed : '') + event.key.toLocaleLowerCase()
      typedAt = time
      const repeated = [...typed].every(letter => letter === typed[0])
      const query = repeated ? typed[0] : typed
      const start = query.length === 1 ? index + 1 : Math.max(index, 0)
      for (let shift = 0; shift < items.length; shift++) {
        const candidate = (start + shift) % items.length
        if (items[candidate].title.toLocaleLowerCase().startsWith(query)) {
          focusOption(candidate)
          break
        }
      }
    }
  }
  event.preventDefault()
}

function dismissOutside(event) {
  if (open.value && !root.value?.contains(event.target)) close()
}
function leave(event) {
  if (open.value && !root.value?.contains(event.relatedTarget)) close()
}
onMounted(() => document.addEventListener('pointerdown', dismissOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', dismissOutside))
</script>

<template>
  <div ref="root" class="blueprint-picker relative grid min-w-0 gap-1" @focusout="leave">
    <label :id="`${id}-label`" :for="id" class="text-xs font-semibold">{{ label }}</label>
    <div class="relative min-w-0">
      <button
        :id="id" ref="trigger" type="button" class="blueprint-picker-trigger"
        aria-haspopup="listbox" :aria-expanded="open" :aria-controls="open ? `${id}-options` : undefined"
        :aria-labelledby="`${id}-label ${id}-value`"
        @click="open ? close() : show()"
        @keydown.down.prevent="show(1)" @keydown.up.prevent="show(-1)"
      >
        <span :id="`${id}-value`" class="min-w-0 truncate">{{ current?.title }}</span>
        <ChevronDown :size="15" class="shrink-0" aria-hidden="true" />
      </button>
      <div
        v-if="open" :id="`${id}-options`" ref="menu" role="listbox" class="blueprint-picker-list"
        :aria-labelledby="`${id}-label`" @keydown="navigate"
      >
        <div v-for="[group, items] in groups" :key="group" role="group" :aria-label="group || label">
          <div v-if="group" class="blueprint-picker-group" aria-hidden="true">{{ group }}</div>
          <button
            v-for="option in items" :key="option.id" type="button" role="option" tabindex="-1"
            :data-option="option.id" :aria-selected="option.id === value"
            @click="select(option)"
          >
            <span>{{ option.title }}</span>
            <Check v-if="option.id === value" :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.blueprint-picker-trigger {
  display:flex; width:100%; min-height:44px; align-items:center; justify-content:space-between;
  gap:8px; padding:0 10px; border:1px solid #50695e; border-radius:6px;
  background:#22342d; color:#eff5f1; font-size:14px; text-align:left; cursor:pointer;
}
.blueprint-picker-list {
  position:absolute; z-index:40; inset-inline:0; top:calc(100% + 4px);
  max-height:min(21rem, 50dvh); overflow:auto; overscroll-behavior:contain;
  padding:4px; border:1px solid #61786d; border-radius:6px;
  background:#1b2c24; color:#eff5f1; box-shadow:0 8px 20px #0b1410a6;
}
.blueprint-picker-group {
  padding:8px 8px 4px; color:#c4dccf; font-size:12px; font-weight:650;
}
.blueprint-picker-list [role="group"] + [role="group"] {
  margin-top:4px; border-top:1px solid #50695e;
}
.blueprint-picker-list [role="option"] {
  display:grid; width:100%; min-height:44px; grid-template-columns:minmax(0, 1fr) 16px;
  align-items:center; gap:8px; padding:7px 8px; border-radius:4px;
  font-size:14px; line-height:1.35; text-align:left; overflow-wrap:anywhere; cursor:pointer;
}
.blueprint-picker-list [aria-selected="true"] { background:#304a3c; }
.blueprint-picker-list [role="option"]:is(:hover,:focus-visible) {
  background:#385447; outline:1px solid #b4e0c6; outline-offset:-1px;
}
</style>
