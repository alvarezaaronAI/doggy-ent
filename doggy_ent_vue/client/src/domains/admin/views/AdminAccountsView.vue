<script setup>
import { onMounted, ref } from 'vue'
import { ChevronDown, Clock3, Mail, RefreshCw, ShieldCheck, UserPlus } from '@lucide/vue'
import AdminPageHeader from '../components/AdminPageHeader.vue'
import AdminInviteDialog from '../components/AdminInviteDialog.vue'
import { useAdminAccounts } from '../composables/useAdminAccounts.js'

const { directory, busy, error, notice, cancelling, refresh } = useAdminAccounts()
const invite = ref(null)
const expanded = ref('')
const date = value => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const initials = name => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
onMounted(() => refresh())
</script>

<template>
  <section class="admin-page">
    <AdminPageHeader title="Admin accounts" eyebrow="Operations">
      <button class="admin-icon-button" :disabled="busy" title="Refresh accounts" aria-label="Refresh accounts" @click="refresh()">
        <RefreshCw :size="17" aria-hidden="true" />
      </button>
      <button class="admin-button admin-primary" :disabled="busy || !directory" @click="invite.open()">
        <UserPlus :size="18" aria-hidden="true" /> Invite admin
      </button>
    </AdminPageHeader>

    <p v-if="error" role="alert" class="admin-alert admin-error">{{ error }}</p>
    <p v-if="notice" role="status" class="admin-alert">{{ notice }}</p>
    <p v-if="busy && !directory" class="admin-state" role="status">Loading accounts...</p>
    <template v-if="directory">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-line)] pb-3">
        <h2>Team <span class="admin-muted ml-1">{{ directory.accounts.length }}</span></h2>
        <span class="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-accent)]">
          <ShieldCheck :size="16" aria-hidden="true" /> Full admin access
        </span>
      </div>
      <div v-for="member in directory.accounts" :key="member.id" class="border-b border-[var(--admin-line)]">
        <button class="group flex w-full items-center gap-3 rounded-sm py-4 text-left hover:bg-[var(--admin-soft)] sm:px-2"
          :aria-expanded="expanded === member.id" :aria-controls="'staff-' + member.id"
          @click="expanded = expanded === member.id ? '' : member.id">
          <span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--admin-soft)] font-semibold text-[var(--admin-accent)]">
            {{ initials(member.name || member.email) }}
          </span>
          <span class="grid min-w-0 grow items-center gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
            <span class="[overflow-wrap:anywhere]">
              <span class="font-semibold">{{ member.name }}</span>
              <span v-if="member.id === directory.currentAdminId" class="admin-muted ml-2">(You)</span>
              <span class="admin-muted mt-0.5 block">{{ member.email }}</span>
            </span>
            <span class="w-fit rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="member.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'">
              {{ member.status === 'ACTIVE' ? 'Active' : 'Deactivated' }}
            </span>
          </span>
          <ChevronDown aria-hidden="true" :size="18" class="shrink-0" :class="{ 'rotate-180': expanded === member.id }" />
        </button>
        <dl v-show="expanded === member.id" :id="'staff-' + member.id"
          class="mb-4 grid gap-4 rounded-md border border-[var(--admin-line)] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
          <div><dt class="admin-muted mb-1">Role</dt><dd>Administrator</dd></div>
          <div><dt class="admin-muted mb-1">Joined</dt><dd>{{ date(member.createdAt) }}</dd></div>
          <div><dt class="admin-muted mb-1">Latest saved session</dt><dd>{{ member.lastSessionAt ? date(member.lastSessionAt) : 'None on file' }}</dd></div>
          <div><dt class="admin-muted mb-1">Unexpired sessions</dt><dd>{{ member.sessionCount }}</dd></div>
        </dl>
      </div>

      <h2 class="mt-9 border-b border-[var(--admin-line)] pb-3">
        Pending invitations <span class="admin-muted ml-1">{{ directory.invitations.length }}</span>
      </h2>
      <p v-if="!directory.invitations.length" class="admin-muted flex items-center gap-2 py-5">
        <Mail :size="16" aria-hidden="true" /> No pending invitations
      </p>
      <div v-for="item in directory.invitations" :key="item.id" class="flex flex-wrap items-center gap-3 border-b border-[var(--admin-line)] py-4 sm:px-2">
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-900"><Clock3 :size="18" aria-hidden="true" /></span>
        <div class="min-w-0 flex-1 basis-44 [overflow-wrap:anywhere]">
          <h3>{{ item.name }}</h3>
          <p class="admin-muted mt-0.5">{{ item.email }}</p>
          <p class="admin-muted mt-1">Invited by {{ directory.accounts.find(a => a.id === item.inviterId)?.name || 'Admin' }} &middot; Expires {{ date(item.expiresAt) }}</p>
        </div>
        <div v-if="cancelling === item.id" class="flex flex-wrap gap-2">
          <button class="admin-button" @click="cancelling = ''">Keep invitation</button>
          <button class="admin-button text-red-800" :disabled="busy" @click="refresh(item.id)">Confirm cancellation</button>
        </div>
        <button v-else class="admin-button" :disabled="busy" @click="cancelling = item.id">Cancel invitation</button>
      </div>
    </template>
    <AdminInviteDialog ref="invite" :admin-email="directory?.accounts.find(a => a.id === directory.currentAdminId)?.email || ''" @created="refresh()" />
  </section>
</template>
