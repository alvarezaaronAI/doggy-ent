<script setup>
import { ClipboardList, History, PackagePlus, RefreshCw, Scale } from '@lucide/vue'
import { onMounted, reactive } from 'vue'
import AdminPageHeader from '../components/AdminPageHeader.vue'
import AdminBatchForm from '../components/production/AdminBatchForm.vue'
import AdminBatchHistory from '../components/production/AdminBatchHistory.vue'
import AdminBatchWeighIns from '../components/production/AdminBatchWeighIns.vue'
import AdminMeatReceipts from '../components/production/AdminMeatReceipts.vue'
import { useAdminBatchPlanner } from '../composables/useAdminBatchPlanner.js'

const workspace = reactive(useAdminBatchPlanner())
const views = [
  { id: 'receipts', title: 'Meat receipts', icon: PackagePlus },
  { id: 'weigh-ins', title: 'Weigh-ins', icon: Scale },
  { id: 'planner', title: 'Batch planner', icon: ClipboardList },
  { id: 'history', title: 'Posted batches', icon: History },
]
onMounted(workspace.refresh)
</script>

<template>
  <section class="admin-page">
    <AdminPageHeader title="Batch Planner" eyebrow="Operations">
      <button type="button" class="admin-button" title="Refresh saved stock" aria-label="Refresh saved stock"
        :disabled="workspace.loading || workspace.saving" @click="workspace.refresh">
        <RefreshCw :size="18" aria-hidden="true" />
      </button>
    </AdminPageHeader>

    <div class="flex flex-wrap gap-2 border-b border-[#d6e2d9] pb-3" role="group" aria-label="Batch Planner views">
      <button v-for="view in views" :key="view.id" class="admin-button" type="button"
        :class="{ 'admin-primary': workspace.tab === view.id }" :aria-pressed="workspace.tab === view.id"
        :disabled="workspace.saving" @click="workspace.switchTab(view.id)">
        <component :is="view.icon" :size="16" aria-hidden="true" />{{ view.title }}
      </button>
    </div>
    <p v-if="workspace.loading" role="status" class="admin-muted">Loading saved stock...</p>
    <p v-if="workspace.loadError" class="admin-alert admin-error" role="alert">{{ workspace.loadError }}</p>
    <p v-if="workspace.actionError" class="admin-alert admin-error" role="alert">{{ workspace.actionError }}</p>
    <p v-if="workspace.message" class="admin-alert admin-success" role="status">{{ workspace.message }}</p>
    <button v-if="workspace.pending && !workspace.saving" type="button" class="admin-button justify-self-start" @click="workspace.retry">
      <RefreshCw :size="16" aria-hidden="true" />Retry the same submission
    </button>

    <template v-if="workspace.data">
      <AdminMeatReceipts v-if="workspace.tab === 'receipts'" :workspace="workspace" />
      <AdminBatchWeighIns v-else-if="workspace.tab === 'weigh-ins'" :workspace="workspace" />
      <AdminBatchForm v-else-if="workspace.tab === 'planner'" :workspace="workspace" />
      <AdminBatchHistory v-else :workspace="workspace" />
    </template>
  </section>
</template>
