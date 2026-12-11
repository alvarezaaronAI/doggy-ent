<script setup>
import { ClipboardCheck, Plus, Trash2 } from '@lucide/vue'
import { dollarsFromCents as money, MEAT_OPTIONS, meatLabel, ounces, pounds } from '../../composables/useAdminBatchPlanner.js'
defineProps({ workspace: { type: Object, required: true } })
</script>

<template>
  <form class="grid min-w-0 gap-7" @submit.prevent="workspace.submitBatch">
    <fieldset :disabled="workspace.loading || workspace.saving || !!workspace.pending || !!workspace.loadError" class="grid min-w-0 gap-7">
      <div class="grid min-w-0 items-start gap-7 xl:grid-cols-2">
        <section class="min-w-0 space-y-3" aria-labelledby="batch-inputs-title">
          <h2 id="batch-inputs-title" class="admin-section-title">Meat used</h2>
          <p v-if="!workspace.receipts.length" class="admin-muted">No raw stock is available. <button type="button" class="underline" @click="workspace.switchTab('receipts')">Receive meat</button></p>
          <p v-if="workspace.data?.moreReceipts" class="admin-muted">Showing the first 100 open receipts by received date.</p>
          <div v-for="(line, index) in workspace.inputs" :key="line.key" class="grid gap-2 border-b border-[#d6e2d9] pb-3">
            <label class="admin-field">Meat receipt {{ index + 1 }}
              <select v-model="line.receiptId" required @change="workspace.pickInput(index)">
                <option value="">Choose a receipt</option>
                <option v-for="row in workspace.receiptOptions(index)" :key="row.id" :value="row.id">
                  {{ meatLabel(row.meat) }} · {{ row.supplier }} · {{ row.lot }} ({{ ounces(row.remainingMg) }} left)
                </option>
              </select>
            </label>
            <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,6rem)_auto] items-end gap-2">
              <label class="admin-field">Weight used
                <input v-model="line.amount" type="number" min="0.0001" step="any" required />
              </label>
              <label class="admin-field">Unit
                <select v-model="line.unit"><option>lb</option><option>oz</option><option>g</option></select>
              </label>
              <button v-if="index > 0" class="admin-button" type="button" title="Remove receipt" :aria-label="'Remove receipt ' + (index + 1)" @click="workspace.inputs.splice(index, 1)">
                <Trash2 :size="16" aria-hidden="true" />
              </button>
            </div>
          </div>
          <button class="admin-button" type="button" :disabled="!workspace.inputs[0].receiptId || workspace.inputs.length >= 12 || !workspace.receiptOptions(workspace.inputs.length).length" @click="workspace.addInput">
            <Plus :size="16" aria-hidden="true" />Add receipt
          </button>
          <p v-if="workspace.inputMg && !workspace.inputValid" class="admin-muted">Check how much is available on each receipt.</p>
        </section>

        <section class="min-w-0 space-y-3" aria-labelledby="batch-plan-title">
          <h2 id="batch-plan-title" class="admin-section-title">Yield planner</h2>
          <div class="grid gap-3 sm:grid-cols-2">
            <label v-if="!workspace.activeMeat" class="admin-field">Estimate for
              <select v-model="workspace.batch.planMeat">
                <option v-for="type in MEAT_OPTIONS" :key="type" :value="type">{{ meatLabel(type) }}</option>
              </select>
            </label>
            <label class="admin-field">Expected yield (%)
              <input v-model="workspace.batch.yield" type="number" min="0" max="100" step="any" @input="workspace.yieldBasis = null" />
            </label>
            <label class="admin-field">Weight per bag
              <input v-model="workspace.batch.fill" type="number" min="0.0001" step="any" />
            </label>
            <label class="admin-field">Bag weight unit
              <select v-model="workspace.batch.fillUnit"><option>oz</option><option>g</option><option>lb</option></select>
            </label>
            <label class="admin-field">Target bags
              <input v-model="workspace.batch.target" type="number" min="1" max="10000" step="1" />
            </label>
          </div>
          <dl v-if="workspace.yieldProfile?.usable || workspace.yieldProfile?.beforePacking" class="grid gap-2">
            <template v-for="[basis, name] in [['usable', 'Usable yield'], ['beforePacking', 'Yield before packing']]" :key="basis">
              <div v-if="workspace.yieldProfile[basis]" class="flex flex-wrap items-center justify-between gap-2">
                <dt class="admin-muted">{{ name }}</dt>
                <dd class="flex flex-wrap items-center gap-2">
                  <strong>{{ workspace.yieldProfile[basis].percent }}%</strong>
                  <span class="admin-muted">({{ workspace.yieldProfile[basis].samples }} {{ workspace.yieldProfile[basis].samples === 1 ? 'batch' : 'batches' }})</span>
                  <span v-if="workspace.yieldBasis === basis" class="admin-muted">In use</span>
                  <button v-else class="admin-button" type="button" :aria-label="'Use ' + name.toLowerCase()" @click="workspace.useMeasuredYield(basis)">Use rate</button>
                </dd>
              </div>
            </template>
          </dl>
          <p v-else class="admin-muted">No completed weigh-ins for this meat yet.</p>
          <dl class="grid gap-2 border-y border-[#d6e2d9] py-3">
            <div v-if="workspace.requiredMg" class="flex flex-wrap justify-between gap-2"><dt>{{ workspace.yieldBasis === 'beforePacking' ? 'Raw meat for target (before packing loss)' : 'Raw meat for target' }}</dt><dd class="font-semibold">{{ pounds(workspace.requiredMg) }} / {{ ounces(workspace.requiredMg) }}</dd></div>
            <template v-if="workspace.plan">
              <div class="flex flex-wrap justify-between gap-2"><dt>Expected finished weight</dt><dd>{{ ounces(workspace.plan.finishedMg) }}</dd></div>
              <div class="flex flex-wrap justify-between gap-2"><dt>{{ workspace.yieldBasis === 'beforePacking' ? 'Estimated max. bags before packing loss' : 'Whole bags / leftover' }}</dt><dd class="font-semibold">{{ workspace.plan.bags }} bags / {{ ounces(workspace.plan.leftoverMg) }}</dd></div>
              <div class="flex flex-wrap justify-between gap-2"><dt>Estimated batch cost <span v-if="!workspace.completeCosts" class="admin-muted">(partial)</span></dt><dd>{{ money(workspace.plan.prospectiveCostCents) }}</dd></div>
              <div v-if="workspace.plan.bags && workspace.yieldBasis !== 'beforePacking'" class="flex flex-wrap justify-between gap-2"><dt>Cost per full bag <span class="admin-muted">(no leftover credit)</span></dt><dd>{{ money(workspace.plan.prospectiveCostCents / workspace.plan.bags) }}</dd></div>
              <template v-if="workspace.plan.catalogSalesCents !== null">
                <div class="flex flex-wrap justify-between gap-2"><dt>{{ workspace.yieldBasis === 'beforePacking' ? 'Catalog sales ceiling' : 'Catalog sales if all estimated bags sell' }}</dt><dd>{{ money(workspace.plan.catalogSalesCents) }}</dd></div>
                <div v-if="workspace.completeCosts && workspace.yieldBasis !== 'beforePacking'" class="flex flex-wrap justify-between gap-2"><dt>After batch cost, before selling expenses</dt><dd :class="{ 'font-semibold text-red-700': workspace.plan.catalogSalesCents < workspace.plan.prospectiveCostCents }">{{ money(workspace.plan.catalogSalesCents - workspace.plan.prospectiveCostCents) }}</dd></div>
              </template>
            </template>
            <div v-else-if="!workspace.requiredMg" class="admin-muted">{{ workspace.batch.yield !== '' && Number(workspace.batch.yield) === 0 ? '0% yield: no bags projected.' : 'No yield estimate yet.' }}</div>
          </dl>
        </section>
      </div>

      <section class="min-w-0 space-y-4 border-t border-[#d6e2d9] pt-5" aria-labelledby="batch-actual-title">
        <h2 id="batch-actual-title" class="admin-section-title">Actual batch</h2>
        <div class="grid gap-3 sm:grid-cols-3">
          <label class="admin-field">Finished weight<input v-model="workspace.batch.finished" type="number" min="0.0001" step="any" required /></label>
          <label class="admin-field">Finished weight unit<select v-model="workspace.batch.finishedUnit"><option>oz</option><option>g</option><option>lb</option></select></label>
          <label class="admin-field">Retained unpacked ({{ workspace.batch.finishedUnit }})<input v-model="workspace.batch.retained" type="number" min="0" step="any" placeholder="0" /></label>
          <label class="admin-field">Packaging (USD)<input v-model="workspace.batch.packaging" type="number" step="0.01" min="0" placeholder="0.00" required /></label>
          <label class="admin-field">Labor (USD)<input v-model="workspace.batch.labor" type="number" step="0.01" min="0" placeholder="0.00" required /></label>
          <label class="admin-field">Other batch costs (USD)<input v-model="workspace.batch.other" type="number" step="0.01" min="0" placeholder="0.00" required /></label>
        </div>
        <p v-if="!workspace.variants.length" class="admin-muted">No active, stock-tracked SKU is available.</p>
        <p v-if="workspace.data?.moreVariants" class="admin-muted">Showing the first 200 stock-tracked SKUs.</p>
        <div v-for="(line, index) in workspace.outputs" :key="line.key" class="grid items-end gap-2 border-b border-[#d6e2d9] pb-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,4.5rem)_auto]">
          <label class="admin-field">Finished SKU {{ index + 1 }}
            <select v-model="line.variantId" required @change="workspace.pickOutput(index)">
              <option value="">Choose a SKU</option>
              <option v-for="row in workspace.skuOptions(index)" :key="row.id" :value="row.id">{{ row.product.name }} · {{ row.size }} · {{ row.sku }}</option>
            </select>
          </label>
          <label class="admin-field">Actual bags<input v-model="line.bags" type="number" min="1" max="10000" step="1" required /></label>
          <label class="admin-field">Total packed weight<input v-model="line.weight" type="number" min="0.0001" step="any" required /></label>
          <label class="admin-field">Unit<select v-model="line.unit"><option>oz</option><option>g</option><option>lb</option></select></label>
          <button v-if="index > 0" class="admin-button justify-self-start" type="button" title="Remove SKU" :aria-label="'Remove SKU ' + (index + 1)" @click="workspace.outputs.splice(index, 1)">
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </div>
        <button class="admin-button" type="button" :disabled="!workspace.outputs[0].variantId || workspace.outputs.length >= 12 || !workspace.skuOptions(workspace.outputs.length).length" @click="workspace.addOutput">
          <Plus :size="16" aria-hidden="true" />Add SKU
        </button>
        <p v-if="workspace.actual.discardedMg < 0" class="admin-alert admin-error" role="alert">Packed and retained weight exceed the recorded finished weight.</p>
        <p v-else-if="workspace.actual.discardedMg !== null" class="admin-muted">Discarded or unusable: {{ ounces(workspace.actual.discardedMg) }}. Retained weight stays out of sellable stock.</p>
        <label class="flex items-start gap-2">
          <input v-model="workspace.batch.confirm" class="mt-1" type="checkbox" :disabled="!workspace.actual.ready" />
          <span>Confirm {{ workspace.actual.totalBags }} finished bags and the raw meat used.</span>
        </label>
        <button class="admin-button admin-primary" type="submit" :disabled="!workspace.actual.ready || !workspace.batch.confirm">
          <ClipboardCheck :size="18" aria-hidden="true" />Post batch to inventory
        </button>
      </section>
    </fieldset>
  </form>
</template>
