<script setup>
import { ArrowRight, Check, FileCode2 } from '@lucide/vue'
import { formatAdminDate } from '../utils/adminWorkspace.formatters'
import { issueIsOpen } from './useBlueprintIncidents'

defineProps({
  node: { type: Object, required: true },
  incoming: { type: Array, required: true },
  outgoing: { type: Array, required: true },
  incidents: { type: Array, default: () => [] },
  monitoring: Boolean,
  available: Boolean,
  busy: Boolean,
})
const emit = defineEmits(['resolve', 'select'])
const kinds = { vue: 'Vue widget', state: 'Browser logic or state', server: 'Server', provider: 'External provider', database: 'Database' }
</script>

<template>
  <aside class="blueprint-inspector grid min-w-0 gap-5 border-t border-emerald-100/15 px-3 py-4 sm:grid-cols-2 sm:px-5" aria-labelledby="blueprint-node-title">
    <div class="min-w-0">
      <div class="text-xs text-emerald-100/70">{{ kinds[node.kind] }}</div>
      <h2 id="blueprint-node-title" class="mt-1">{{ node.name }}</h2>
      <p class="mt-1 text-sm text-emerald-50/80">{{ node.description }}</p>
      <div v-if="incoming.length || outgoing.length" class="mt-3 grid gap-2">
        <div v-for="[label, links] in [['Receives from', incoming], ['Points to', outgoing]]" :key="label">
          <span v-if="links.length" class="block text-xs text-emerald-100/70">{{ label }}</span>
          <button
            v-for="item in links" :key="item.id" type="button"
            class="mt-1 mr-1 inline-flex min-h-9 cursor-pointer items-center gap-1 rounded border border-emerald-100/25 px-2 text-xs hover:border-emerald-100/70"
            @click="emit('select', item.id)"
          >
            <ArrowRight :size="13" aria-hidden="true" /> {{ item.name }}
          </button>
        </div>
      </div>
    </div>
    <div class="min-w-0">
      <h3 class="flex items-center gap-2"><FileCode2 :size="16" aria-hidden="true" /> Source files</h3>
      <ul class="mt-1 space-y-1">
        <li v-for="file in [node.file, ...node.related]" :key="file">
          <code class="font-mono text-xs break-all text-emerald-100">{{ file }}</code>
        </li>
      </ul>
    </div>
    <section v-if="monitoring" aria-label="Observed incident history" class="border-t border-emerald-100/15 pt-3 sm:col-span-2">
      <h3>Observed incident history</h3>
      <p v-if="!node.diagnostic" class="mt-1 text-emerald-100/75">This component does not report incidents yet.</p>
      <p v-else-if="!available" class="mt-1 text-emerald-100/75">No history available.</p>
      <p v-else-if="!incidents.length" class="mt-1 text-emerald-100/75">No incidents recorded for this component.</p>
      <article v-for="issue in incidents" :key="issue.caseNumber" class="mt-3 space-y-2 border-b border-emerald-100/15 pb-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p class="font-semibold">{{ issue.summary }}</p>
            <p class="text-xs text-emerald-100/75">{{ issue.caseNumber }} · {{ issue.status }} · {{ issue.occurrenceCount }} recorded</p>
          </div>
          <button v-if="issueIsOpen(issue)" type="button" class="blueprint-command" :disabled="busy" @click="emit('resolve', issue.caseNumber)">
            <Check :size="15" aria-hidden="true" /> Resolve incident
          </button>
        </div>
        <dl class="grid gap-2 text-xs sm:grid-cols-3">
          <div><dt class="text-emerald-100/70">Where</dt><dd>{{ issue.route }}</dd></div>
          <div><dt class="text-emerald-100/70">First seen</dt><dd>{{ formatAdminDate(issue.firstSeenAt) }}</dd></div>
          <div><dt class="text-emerald-100/70">Last seen</dt><dd>{{ formatAdminDate(issue.lastSeenAt) }}</dd></div>
        </dl>
        <p class="text-xs text-emerald-100/75">{{ issue.safeDetails }}</p>
        <details v-if="issue.events?.length" class="text-xs">
          <summary class="cursor-pointer py-2">Recent history</summary>
          <ul class="space-y-2 border-l border-emerald-100/25 pl-3">
            <li v-for="event in issue.events.slice(0, 10)" :key="event.id" class="flex flex-wrap gap-x-2">
              <span>{{ formatAdminDate(event.createdAt) }}</span><span>{{ event.eventType }}</span>
              <span v-if="event.metadata?.httpStatus">HTTP {{ event.metadata.httpStatus }}</span>
              <RouterLink
                v-if="event.metadata?.customerId"
                :to="{ name: 'admin-customer-detail', params: { customerId: event.metadata.customerId } }"
                class="text-emerald-100 underline underline-offset-2"
              >Linked customer</RouterLink>
              <span v-else-if="event.actorType === 'SYSTEM'" class="text-emerald-100/75">No verified customer linked</span>
            </li>
          </ul>
        </details>
      </article>
    </section>
  </aside>
</template>
