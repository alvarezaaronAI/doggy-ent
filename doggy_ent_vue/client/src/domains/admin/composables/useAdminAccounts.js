import { ref } from 'vue'
import { fetchDirectory, revokeInvitation } from '../api/adminAccounts.api.js'

export function useAdminAccounts() {
  const directory = ref(null)
  const busy = ref(false)
  const error = ref('')
  const notice = ref('')
  const cancelling = ref('')

  async function refresh(revokeId) {
    if (busy.value) return
    busy.value = true
    error.value = notice.value = cancelling.value = ''
    try {
      if (revokeId) {
        await revokeInvitation(revokeId)
        notice.value = 'Invitation cancelled.'
      }
      directory.value = await fetchDirectory()
    } catch (err) {
      directory.value = null
      error.value = err.message
    } finally {
      busy.value = false
    }
  }
  return { directory, busy, error, notice, cancelling, refresh }
}
