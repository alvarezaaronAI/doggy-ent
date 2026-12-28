import { computed, onScopeDispose, ref, toValue } from 'vue'
import { fetchDevelopmentContext } from '@shared/api/development.api.js'
import { fetchAdminInternalIssues, updateAdminInternalIssue } from '../api/adminSupport.api.js'

const closed = new Set(['RESOLVED', 'CLOSED'])

export function issueIsOpen(issue) {
  return !closed.has(issue.status)
}

export function useBlueprintIncidents(map, {
  check = fetchDevelopmentContext, fetchIssues = fetchAdminInternalIssues, update = updateAdminInternalIssue,
} = {}) {
  const issues = ref([]), loading = ref(false), saving = ref(false), error = ref('')
  const checkedAt = ref(null)
  let disposed = false
  let generation = 0

  const byNode = computed(() => Object.fromEntries(Object.entries(toValue(map).nodes).map(([id, node]) => [
    id, node.diagnostic ? issues.value.filter(issue => issue.source === 'blueprint:' + node.diagnostic) : [],
  ])))
  const status = computed(() => Object.fromEntries(Object.entries(byNode.value).map(([id, records]) => {
    const open = records.filter(issueIsOpen)
    return [id, open.some(issue => issue.status !== 'MONITORING') ? 'open' : open.length ? 'monitoring' : 'not-observed']
  })))

  async function verifyLocal() {
    const result = await check()
    if (result?.development?.target?.code !== 'LOCAL' || result.development.databaseConnected !== true) {
      throw new Error('Local database not verified')
    }
  }
  async function refresh() {
    if (disposed || loading.value || saving.value) return
    const run = ++generation
    loading.value = true
    error.value = ''
    try {
      await verifyLocal()
      const result = await fetchIssues({ category: 'SYSTEM_BLUEPRINT' })
      if (!disposed && run === generation) {
        issues.value = result.issues
        checkedAt.value = new Date()
      }
    } catch {
      if (!disposed && run === generation) {
        issues.value = []
        checkedAt.value = null
        error.value = 'History unavailable. Confirm the Admin API is connected to its local database and try again.'
      }
    } finally {
      if (run === generation) loading.value = false
    }
  }
  async function resolve(caseNumber) {
    if (disposed || loading.value || saving.value || !issues.value.some(issue =>
      issue.caseNumber === caseNumber && issueIsOpen(issue))) return
    saving.value = true
    error.value = ''
    try {
      await verifyLocal()
      const result = await update(caseNumber, { status: 'RESOLVED' })
      if (!disposed) issues.value = issues.value.map(issue => issue.caseNumber === caseNumber ? result : issue)
    } catch {
      if (!disposed) error.value = 'Could not resolve the incident. No status change was confirmed.'
    } finally { saving.value = false }
  }
  onScopeDispose(() => { disposed = true; generation++ })
  return { byNode, status, loading, saving, error, checkedAt, refresh, resolve }
}
