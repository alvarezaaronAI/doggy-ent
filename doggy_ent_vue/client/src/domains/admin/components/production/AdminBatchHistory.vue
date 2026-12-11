<script setup>
import { computed } from 'vue'
import { formatAdminDate } from '../../utils/adminWorkspace.formatters.js'
import { dollarsFromCents as money, ounces } from '../../composables/useAdminBatchPlanner.js'
const props = defineProps({ workspace: { type: Object, required: true } })
const batches = computed(() => props.workspace.data?.batches || [])
const recentStock = computed(() => {
  const produced = new Set(batches.value.flatMap(batch => batch.outputs.map(row => row.variantId)))
  return props.workspace.variants.filter(variant => produced.has(variant.id))
})
const total = batch => batch.meatCostCents + batch.packagingCents + batch.laborCents + batch.otherCents
</script>

<template>
  <div class="grid items-start gap-7 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <section class="min-w-0">
      <h2 class="admin-section-title mb-3">Recent posted batches</h2>
      <p v-if="!batches.length" class="admin-muted">No batches have been posted yet.</p>
      <details v-for="batch in batches" :key="batch.id" class="border-b border-[#d6e2d9] py-3">
        <summary class="cursor-pointer break-words py-1">
          <strong>{{ batch.productName }}</strong>
          <span class="admin-muted"> · {{ formatAdminDate(batch.createdAt) }} · {{ batch.outputs.reduce((sum, row) => sum + row.bags, 0) }} bags</span>
        </summary>
        <dl class="grid gap-2 py-3 sm:grid-cols-2">
          <div><dt class="admin-muted">Raw meat used</dt><dd>{{ ounces(batch.inputMg) }}</dd></div>
          <div><dt class="admin-muted">Finished / packed</dt><dd>{{ ounces(batch.finishedMg) }} / {{ ounces(batch.packedMg) }}</dd></div>
          <div><dt class="admin-muted">Retained / discarded</dt><dd>{{ ounces(batch.retainedMg) }} / {{ ounces(batch.finishedMg - batch.packedMg - batch.retainedMg) }}</dd></div>
          <div><dt class="admin-muted">Batch cost</dt><dd>{{ money(total(batch)) }} <span v-if="batch.retainedMg" class="admin-muted">({{ money(batch.retainedCostCents) }} unpacked)</span></dd></div>
        </dl>
        <ul aria-label="Finished SKUs" class="grid gap-2">
          <li v-for="row in batch.outputs" :key="row.sku" class="break-words rounded-md border border-[#d6e2d9] px-3 py-2">
            <strong>{{ row.size }} · {{ row.sku }}</strong>
            <p class="admin-muted">{{ row.bags }} bags · {{ money(row.costCents / row.bags) }}/bag · {{ money(row.costCents) }} total</p>
            <p class="admin-muted">{{ money(row.catalogPriceCents * row.bags) }} at catalog price when posted</p>
          </li>
        </ul>
        <p class="admin-muted mt-3 break-words">Lots: {{ batch.inputs.map(row => row.receipt.supplier + ' / ' + row.receipt.lot).join(', ') }}</p>
      </details>
    </section>
    <section class="min-w-0">
      <h2 class="admin-section-title mb-3">Current stock from recent batches</h2>
      <p v-if="!recentStock.length" class="admin-muted">No current SKU matches the recent batches.</p>
      <ul class="divide-y divide-[#d6e2d9]">
        <li v-for="row in recentStock" :key="row.sku" class="flex flex-wrap justify-between gap-2 break-all py-2">
          <span>{{ row.sku }}</span><strong>{{ row.inventory }} available</strong>
        </li>
      </ul>
    </section>
  </div>
</template>
