<script setup>
import { Check, Scale } from '@lucide/vue'
import { computed } from 'vue'
import { MEAT_OPTIONS, meatLabel, ounces } from '../../composables/useAdminBatchPlanner.js'
const props = defineProps({ workspace: { type: Object, required: true } })
const locked = computed(() => props.workspace.loading || props.workspace.saving || !!props.workspace.pending || !!props.workspace.loadError)
const title = row => meatLabel(row.meat) + (row.reference ? ' · ' + row.reference : '')
</script>

<template>
  <div class="grid items-start gap-7 xl:grid-cols-2">
    <div class="grid min-w-0 gap-7">
      <form class="grid gap-3" @submit.prevent="workspace.submitWeighIn">
        <h2 class="admin-section-title">1. Weigh before batching</h2>
        <fieldset class="grid min-w-0 gap-3" :disabled="locked">
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="admin-field">Meat
              <select v-model="workspace.weighIn.meat">
                <option v-for="meat in MEAT_OPTIONS" :key="meat" :value="meat">{{ meatLabel(meat) }}</option>
              </select>
            </label>
            <label class="admin-field">Batch or lot reference (optional)
              <input v-model.trim="workspace.weighIn.reference" maxlength="80" />
            </label>
            <label class="admin-field">Raw net weight
              <input v-model="workspace.weighIn.weight" type="number" min="0.0001" step="any" required />
            </label>
            <label class="admin-field">Raw weight unit
              <select v-model="workspace.weighIn.unit"><option>lb</option><option>oz</option><option>g</option></select>
            </label>
          </div>
          <button class="admin-button admin-primary justify-self-start" type="submit">
            <Scale :size="17" aria-hidden="true" />Save raw weight
          </button>
        </fieldset>
      </form>
      <section class="min-w-0 border-t border-[#d6e2d9] pt-5">
        <h2 class="admin-section-title mb-3">2. Weigh after batching</h2>
        <p v-if="!workspace.data?.openWeighIns.length" class="admin-muted">No batches awaiting a finished weight.</p>
        <p v-if="workspace.data?.moreWeighIns" class="admin-muted">Showing the first 100 open weigh-ins.</p>
        <ul class="divide-y divide-[#d6e2d9]">
          <li v-for="row in workspace.data?.openWeighIns" :key="row.id" class="grid gap-3 break-words py-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <strong>{{ title(row) }}</strong>
                <p class="admin-muted">{{ ounces(row.rawMg) }} raw · {{ row.createdAt.slice(0, 10) }}</p>
              </div>
              <button v-if="workspace.finish.id !== row.id" class="admin-button" type="button" :disabled="locked"
                @click="workspace.selectFinish(row)"><Scale :size="17" aria-hidden="true" />Record finished weight</button>
            </div>
            <form v-if="workspace.finish.id === row.id" @submit.prevent="workspace.submitFinish">
              <fieldset :disabled="locked" class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,7rem)]">
                <label class="admin-field">Finished net weight<input v-model="workspace.finish.weight" type="number" step="any" min="0" required /></label>
                <label class="admin-field">Finished weight unit<select v-model="workspace.finish.unit"><option>oz</option><option>lb</option><option>g</option></select></label>
                <button class="admin-button admin-primary justify-self-start sm:col-span-2" type="submit">
                  <Check :size="17" aria-hidden="true" />Save finished weight
                </button>
              </fieldset>
            </form>
          </li>
        </ul>
      </section>
    </div>
    <section class="min-w-0">
      <h2 class="admin-section-title mb-3">Completed weigh-ins</h2>
      <p v-if="!workspace.data?.finishedWeighIns.length" class="admin-muted">No completed measurements yet.</p>
      <ul class="divide-y divide-[#d6e2d9]">
        <li v-for="row in workspace.data?.finishedWeighIns" :key="row.id" class="flex flex-wrap justify-between gap-3 break-words py-3">
          <div class="min-w-0">
            <strong>{{ title(row) }}</strong><p class="admin-muted">{{ row.measuredAt.slice(0, 10) }}</p>
          </div>
          <div class="sm:text-right">
            <strong>{{ Math.round(row.finishedMg / row.rawMg * 10000) / 100 }}% yield</strong>
            <p class="admin-muted">{{ ounces(row.rawMg) }} raw → {{ ounces(row.finishedMg) }} finished</p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
