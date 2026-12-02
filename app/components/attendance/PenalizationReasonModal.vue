<template>
  <transition name="fade-scale">
    <div v-if="modelValue" class="fixed inset-0 z-[140] flex items-center justify-center backdrop-blur-md p-4" @click.self="onBackdrop">
      <div
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="penalization-reason-title"
        class="w-full max-w-[720px] max-h-[92vh] sm:max-h-[90vh] h-full sm:h-auto flex flex-col rounded-2xl border border-white/15 bg-white/10 backdrop-blur-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.6)]"
        @keydown.esc.prevent="requestClose"
      >
        <header class="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/5 rounded-t-2xl">
          <h2 id="penalization-reason-title" class="text-lg font-semibold text-white/90">Penalization: What do you penalize for?</h2>
          <button type="button" class="text-white/70 hover:text-white transition-colors" aria-label="Close" @click="requestClose">
            <Icon name="lucide:x" class="w-5 h-5" />
          </button>
        </header>

        <section class="flex-1 min-h-0 overflow-y-auto px-5 py-5">
          <div role="group" aria-label="Reasons to penalize" class="flex flex-col gap-3">
            <PenalizationReasonOption
              v-for="reason in reasons"
              :key="reason.id"
              :ref="el => setOptionRef(reason.id, el)"
              :reason="reason"
              :selected="selected.includes(reason.id)"
              :disabled="disabledIds.includes(reason.id)"
              @toggle="toggleReason"
            />
          </div>
          <p v-if="error" class="mt-3 text-xs text-red-400">{{ error }}</p>
        </section>

        <footer class="flex justify-end gap-3 px-5 py-4 border-t border-white/10 bg-[rgba(20,20,30,0.6)] rounded-b-2xl">
          <button type="button" class="px-4 py-2 rounded-lg border border-white/20 bg-white/10 text-sm font-medium text-white/90 hover:bg-white/15 transition-colors" @click="requestClose">Cancel</button>
          <button type="button" class="px-4 py-2 rounded-lg bg-[#5b4bb5] text-sm font-semibold text-white hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed" :disabled="!selected.length || submitting" @click="onContinue">{{ submitting ? 'Creating...' : 'Continue' }}</button>
        </footer>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import { PENALIZATION_REASONS } from '~/constants/penalization'
import PenalizationReasonOption from './PenalizationReasonOption.vue'

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  initialSelected: { type: Array, default: () => [] },
  disabledIds: { type: Array, default: () => [] },
  submitting: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'continue'])

const reasons = PENALIZATION_REASONS
const selected = ref([])
const error = ref('')
const dialogRef = ref(null)
const optionRefs = new Map()
const initialSnapshot = ref([])

function setOptionRef(id, el) { if (el) optionRefs.set(id, el); else optionRefs.delete(id) }
function snapshot() { return [...props.initialSelected].filter(id => reasons.some(r => r.id === id) && !props.disabledIds.includes(id)) }

watch(() => props.modelValue, async (open) => {
  if (open) {
    selected.value = snapshot()
    initialSnapshot.value = [...selected.value]
    error.value = ''
    await nextTick()
    const first = reasons.find(r => !props.disabledIds.includes(r.id))
    const el = first && optionRefs.get(first.id)?.$el?.querySelector('input')
    el?.focus()
    document.addEventListener('keydown', trapFocus)
  } else {
    document.removeEventListener('keydown', trapFocus)
  }
})
onBeforeUnmount(() => document.removeEventListener('keydown', trapFocus))

function toggleReason(id) {
  if (props.disabledIds.includes(id)) return
  const i = selected.value.indexOf(id)
  if (i === -1) selected.value.push(id)
  else selected.value.splice(i, 1)
  if (selected.value.length) error.value = ''
}

function hasChanges() {
  const a = [...selected.value].sort().join('|')
  const b = [...initialSnapshot.value].sort().join('|')
  return a !== b
}
function requestClose() {
  if (props.submitting) return
  if (hasChanges() && !window.confirm('Discard changes?')) return
  emit('update:modelValue', false)
}
function onBackdrop() { requestClose() }
function onContinue() {
  if (props.submitting) return
  if (!selected.value.length) { error.value = 'Select at least one reason to continue.'; return }
  const ordered = reasons.map(r => r.id).filter(id => selected.value.includes(id))
  emit('continue', ordered)
}

function trapFocus(e) {
  if (e.key !== 'Tab' || !dialogRef.value) return
  const focusables = dialogRef.value.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
  if (!focusables.length) return
  const first = focusables[0], last = focusables[focusables.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}
</script>

<style scoped>
.fade-scale-enter-active,.fade-scale-leave-active{transition:opacity .25s ease,transform .25s ease}
.fade-scale-enter-from,.fade-scale-leave-to{opacity:0;transform:scale(.96) translateY(8px)}
</style>
