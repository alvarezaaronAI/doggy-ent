<script setup>
import { ref, shallowRef } from 'vue'
import { LockKeyhole, PawPrint } from '@lucide/vue'
import '../../../assets/styles/admin.css'
import { studioApi } from './studio.api.js'
import ContentStudio from './ContentStudio.vue'

const code = ref('')
const access = shallowRef(null)
const busy = ref(false)
const error = ref('')

async function open() {
  error.value = ''
  busy.value = true
  try {
    const api = studioApi(code.value.trim())
    const snapshot = await api.list()
    access.value = { api, snapshot }
  } catch (e) {
    error.value = e.message
  } finally {
    code.value = ''
    busy.value = false
  }
}
</script>

<template>
  <main class="admin-workspace">
    <div class="flex items-center gap-3 border-b border-[var(--admin-line)] bg-white px-5 py-4 md:px-10">
      <span class="grid size-9 place-items-center rounded-full border-2 border-[#2f57b7] bg-[#f2de5c]"><PawPrint :size="21" /></span>
      <strong class="text-base">Chase &amp; Evie Co.</strong>
      <span class="ml-auto flex items-center gap-1.5 text-xs text-[#52675c]"><LockKeyhole :size="14" />Private</span>
    </div>
    <ContentStudio v-if="access" class="px-4 py-6 md:p-8" :partner="access" @leave="access = null" />
    <form v-else class="mx-auto grid max-w-md gap-5 px-5 pt-20" @submit.prevent="open">
      <h1>Content Studio</h1>
      <label class="grid gap-2">Partner access code
        <input v-model="code" type="password" autocomplete="off" autocapitalize="off" maxlength="64" required />
      </label>
      <p v-if="error" class="text-red-800" role="alert">{{ error }}</p>
      <button class="admin-button admin-primary" :disabled="busy || !code.trim()">{{ busy ? 'Checking…' : 'Open checklist' }}</button>
    </form>
  </main>
</template>
