<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { Check, Download, Upload, PawPrint } from '@lucide/vue'
import { sampleImage } from './studioImages.js'
import { sizeLabel } from './studioModel.js'
import { IMAGE_UPLOAD_TYPES, MAX_IMAGE_PIXELS, MAX_IMAGE_UPLOAD_BYTES } from '@storefront-content/mediaRules.js'

const props = defineProps({ item: Object, record: Object, image: String, api: Object, busy: Boolean })
const emit = defineEmits(['saving', 'saved', 'dirty'])
const text = ref(props.record?.text || '')
const feedback = ref('')
const file = ref()
const preview = ref('')
const warning = ref('')
const error = ref('')
const checking = ref(false)
const staff = Boolean(props.api.review)
const approved = computed(() => props.record?.status === 'approved')
const changed = computed(() => Boolean(file.value) || text.value.trim() !== (props.record?.text || '').trim())
const disabled = computed(() => props.busy || checking.value)
watch(() => changed.value || !!feedback.value.trim(), value => emit('dirty', value))
onUnmounted(() => { if (preview.value) URL.revokeObjectURL(preview.value) })

async function selectFile(event) {
  const selected = event.target.files[0]
  if (!selected) return
  checking.value = true
  error.value = warning.value = ''
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  file.value = null
  try {
    if (!IMAGE_UPLOAD_TYPES.includes(selected.type) || !selected.size || selected.size > MAX_IMAGE_UPLOAD_BYTES) throw new Error()
    const bitmap = await createImageBitmap(selected)
    const { width, height } = bitmap
    bitmap.close()
    if (width * height > MAX_IMAGE_PIXELS) throw new Error()
    if (width !== props.item.width || height !== props.item.height) {
      warning.value = 'Selected ' + width + ' × ' + height + ' px. Different from the target; review the crop before approval.'
    }
    preview.value = URL.createObjectURL(selected)
    file.value = selected
  } catch {
    error.value = 'Use a valid JPEG, PNG or WebP up to 8 MB and 20 megapixels.'
  } finally {
    event.target.value = ''
    checking.value = false
  }
}

async function save(action) {
  emit('saving', true)
  error.value = ''
  try {
    if (action === 'submit') {
      await props.api.submit(props.item, props.record?.revision || 0, file.value || text.value)
    } else {
      await props.api.review(props.record, action, feedback.value)
    }
    emit('saved', action)
  } catch (e) {
    error.value = e.message
    emit('saving', false)
  }
}
</script>

<template>
  <div class="grid min-w-0 gap-3 border-b border-[#cedbd3] bg-[#f5faf7] p-4 text-[13px] leading-relaxed">
    <p class="text-[#485f52]">{{ item.hint }}</p>
    <p v-if="record?.feedback" class="rounded bg-amber-50 p-2 text-amber-950"><strong>Review note:</strong> {{ record.feedback }}</p>
    <template v-if="item.kind === 'image'">
      <div class="flex gap-2">
        <figure class="min-w-0 flex-1">
          <div v-if="item.sample === 'logo'" class="grid h-28 place-items-center rounded bg-white">
            <strong v-if="item.id === 'identity.wordmark'">Chase &amp; Evie Co.</strong>
            <PawPrint v-else-if="item.id === 'identity.email-logo'" :size="42" color="#2f57b7" />
            <span v-else class="grid size-14 place-items-center rounded-full border-2 border-[#2f57b7] bg-[#f2de5c]"><PawPrint :size="32" /></span>
          </div>
          <img v-else class="h-28 w-full rounded bg-white object-contain" :src="sampleImage(item)" :alt="item.title" />
          <figcaption class="text-xs">Template</figcaption>
        </figure>
        <figure v-if="image || preview" class="min-w-0 flex-1">
          <img class="h-28 w-full rounded bg-white object-contain" :src="preview || image" alt="Proposed replacement" />
          <figcaption class="text-xs">{{ preview ? 'Selected' : record.width + ' × ' + record.height + ' px' }}</figcaption>
        </figure>
      </div>
      <strong>Target: {{ sizeLabel(item) }}</strong>
      <p v-if="warning" class="text-amber-900" role="status">{{ warning }}</p>
      <p v-else-if="record && (record.width !== item.width || record.height !== item.height)" class="text-amber-900">Submitted size differs from the target.</p>
      <label v-if="!approved" class="relative flex min-w-0 cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-md border border-dashed border-[#86a995] bg-white p-3 text-center focus-within:outline-2">
        <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" :disabled="disabled" @change="selectFile" />
        <Upload :size="18" aria-hidden="true" />
        <span class="font-semibold text-[#176448]">{{ checking ? 'Checking…' : file ? file.name : 'Choose image' }}</span>
        <span>JPEG, PNG or WebP · up to 8 MB</span>
      </label>
      <a v-if="staff && image && approved" class="admin-link justify-center" :download="item.id + '.webp'" :href="image"><Download :size="16" />Download approved image</a>
    </template>
    <template v-else>
      <p class="max-h-40 overflow-y-auto whitespace-pre-line rounded bg-white p-3"><strong class="mb-1 block text-xs text-[#50685a]">Template</strong>{{ item.sample || 'Not supplied yet' }}</p>
      <label class="grid gap-1">{{ approved ? 'Approved text' : 'Replacement text' }}
        <textarea v-model="text" rows="4" maxlength="8000" :readonly="approved" :disabled="disabled" placeholder="Enter the official wording"></textarea>
      </label>
    </template>
    <button v-if="!approved" class="admin-button admin-primary" :disabled="disabled || !changed || (!file && !text.trim()) || !!feedback.trim()" @click="save('submit')">
      {{ busy ? 'Saving…' : 'Submit for review' }}
    </button>
    <div v-if="staff && record && !changed" class="grid gap-2 border-t border-[#cbd6cf] pt-3">
      <label class="grid gap-1">Review note
        <textarea v-model="feedback" rows="2" maxlength="8000" :disabled="disabled" placeholder="What needs to change?"></textarea>
      </label>
      <div class="flex flex-wrap gap-2">
        <button v-if="!approved" class="admin-button admin-primary" :disabled="disabled || (item.kind === 'image' && !image)" @click="save('approved')"><Check :size="16" />Approve</button>
        <button class="admin-button" :disabled="disabled || !feedback.trim()" @click="save('changes')">Request edits</button>
      </div>
    </div>
    <p v-if="record" class="text-xs text-[#52675c]">Revision {{ record.revision }} · {{ new Date(record.updatedAt).toLocaleString() }}</p>
    <p v-if="error" role="alert" class="text-red-800">{{ error }}</p>
  </div>
</template>
