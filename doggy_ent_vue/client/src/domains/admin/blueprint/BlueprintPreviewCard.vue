<script setup>
import { ArrowUpRight, ChevronRight, Layers2, PanelLeft, PanelRight, PanelTop } from '@lucide/vue'
import { useId } from 'vue'

defineProps({ widget: { type: Object, required: true }, selected: Boolean })
const labelId = useId()
const regionIcon = { header: PanelTop, navigation: PanelLeft, aside: PanelRight }
</script>

<template>
  <button
    type="button" class="preview-card" :data-selected="selected || undefined"
    :aria-labelledby="labelId" :aria-describedby="`${labelId}-description`"
  >
    <component :is="regionIcon[widget.region] || Layers2" :size="16" class="preview-icon" aria-hidden="true" />
    <span class="min-w-0">
      <strong :id="labelId" class="block text-sm">{{ widget.title }}</strong>
      <span :id="`${labelId}-description`" class="preview-description">{{ widget.description }}</span>
    </span>
    <component :is="widget.mapId ? ArrowUpRight : ChevronRight" :size="15" aria-hidden="true" />
  </button>
</template>

<style scoped>
.preview-card {
  display:grid; grid-template-columns:16px minmax(0,1fr) 15px; align-items:start;
  gap:8px; width:100%; min-height:55px; padding:8px 10px;
  border:1px solid #537366; border-radius:6px; background:#22372e;
  color:#eff5f1; text-align:start; overflow-wrap:anywhere; cursor:pointer;
}
.preview-card:hover, .preview-card[data-selected], .preview-card[aria-expanded="true"] {
  background:#304a3d; border-color:#add5be;
}
.preview-card:focus-visible { outline:2px solid #b4e0c6; outline-offset:2px; }
.preview-icon { margin-top:2px; color:#bdd4c8; }
.preview-description { display:block; color:#bdd4c8; font-size:12px; line-height:1.45; }
</style>
