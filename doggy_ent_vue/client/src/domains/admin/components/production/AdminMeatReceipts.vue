<script setup>
import { PackagePlus } from '@lucide/vue'
import { dollarsFromCents as money, meatLabel, MEAT_OPTIONS, ounces } from '../../composables/useAdminBatchPlanner.js'
defineProps({ workspace: { type: Object, required: true } })
</script>

<template>
  <div class="grid items-start gap-8 xl:grid-cols-[1fr_1.3fr]">
    <form class="grid min-w-0 gap-4" @submit.prevent="workspace.submitReceipt">
      <h2 class="admin-section-title">Receive meat</h2>
      <fieldset :disabled="workspace.loading || workspace.saving || !!workspace.pending || !!workspace.loadError" class="grid min-w-0 gap-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="admin-field">Meat
            <select v-model="workspace.receipt.meat">
              <option v-for="type in MEAT_OPTIONS" :key="type" :value="type">{{ meatLabel(type) }}</option>
            </select>
          </label>
          <label class="admin-field">Received date
            <input v-model="workspace.receipt.receivedOn" type="date" required />
          </label>
          <label class="admin-field">Supplier
            <input v-model.trim="workspace.receipt.supplier" maxlength="120" required />
          </label>
          <label class="admin-field">Lot or package reference
            <input v-model.trim="workspace.receipt.lot" maxlength="80" required />
          </label>
          <label class="admin-field">Net meat weight
            <input v-model="workspace.receipt.weight" type="number" min="0.0001" step="any" required />
          </label>
          <label class="admin-field">Weight unit
            <select v-model="workspace.receipt.unit"><option>lb</option><option>oz</option><option>g</option></select>
          </label>
          <label class="admin-field">Purchase cost (USD)
            <input v-model="workspace.receipt.paid" type="number" min="0" step="0.01" required />
          </label>
        </div>
        <button class="admin-button admin-primary justify-self-start" type="submit"><PackagePlus :size="18" aria-hidden="true" />Save meat receipt</button>
      </fieldset>
    </form>
    <section class="min-w-0">
      <h2 class="admin-section-title mb-3">Recent receipts</h2>
      <p v-if="!workspace.data?.recentReceipts.length" class="admin-muted">No meat receipts yet.</p>
      <ul v-else class="divide-y divide-[#d6e2d9]">
        <li v-for="row in workspace.data.recentReceipts" :key="row.id" class="grid gap-x-4 gap-y-1 break-words py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div class="min-w-0">
            <strong>{{ meatLabel(row.meat) }} · {{ row.lot }}</strong>
            <p class="admin-muted">{{ row.supplier }} · {{ row.receivedOn.slice(0, 10) }}</p>
          </div>
          <div class="sm:text-right">
            <strong>{{ ounces(row.remainingMg) }} available</strong>
            <p class="admin-muted">{{ ounces(row.receivedMg) }} received · {{ money(row.purchaseCents) }}</p>
            <p class="admin-muted">{{ money(row.purchaseCents * 453592.37 / row.receivedMg) }}/lb</p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
