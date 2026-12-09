<template>
  <Teleport to="body">
    <Transition name="pd-slide">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[150] flex justify-end bg-black/45"
        role="presentation"
        @click.self="onBackdrop"
      >
        <section
          ref="panelRef"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pd-title"
          tabindex="-1"
          class="pd-drawer flex h-[100dvh] w-full max-w-[450px] flex-col overflow-hidden border-l border-white/15 bg-[#0F1B2A]/90 backdrop-blur-2xl text-white shadow-[-24px_0_80px_rgba(0,0,0,0.7)] outline-none min-[480px]:h-full min-[480px]:w-[448px] min-[480px]:max-w-[100vw]"
          style="--pd-surface:transparent;--pd-text:#e8edf3;--pd-muted:#9fb0c3;--pd-label:#e8edf3;--pd-border:rgba(255,255,255,.2);--pd-divider:rgba(255,255,255,.12);--pd-placeholder:#9fb0c3;--pd-primary:#4aff7a;--pd-primary-hover:#3ad967;--pd-primary-disabled:#8fe6a8;--pd-radius:6px;--pd-focus:#4aff7a;"
          @keydown.esc.prevent="onCloseAttempt"
        >
          <header class="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/15 bg-[#0F1B2A]/80 backdrop-blur-2xl px-5 py-4">
            <h2 id="pd-title" class="text-xl font-medium leading-tight text-white/90">Request partial day</h2>
            <button
              type="button"
              aria-label="Close"
              class="shrink-0 rounded p-1 text-white/50 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              @click="onCloseAttempt"
            >
              <Icon name="lucide:x" class="h-5 w-5" />
            </button>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <div class="flex flex-col gap-7">
              <div>
                <label for="pd-date" class="mb-2 block text-[16px] text-[var(--pd-label)]">Select Date <span class="text-red-500">*</span></label>
                <div class="relative w-full max-w-[205px]">
                  <input
                    id="pd-date"
                    ref="firstFieldRef"
                    v-model="form.date"
                    type="date"
                    :max="todayKey"
                    class="pd-field h-10 w-full rounded-[var(--pd-radius)] border border-[var(--pd-border)] bg-white/5 px-3 pr-10 text-[16px] text-[var(--pd-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--pd-focus)]"
                    @change="validateDate"
                  />
                  <Icon name="lucide:calendar" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-muted)]" />
                </div>
                <p v-if="errors.date" class="mt-2 text-xs text-red-500">{{ errors.date }}</p>
              </div>

              <fieldset>
                <legend class="mb-3 block text-[16px] text-[var(--pd-label)]">Request type <span class="text-red-500">*</span></legend>
                <div class="flex flex-row flex-wrap items-center gap-6">
                  <label class="inline-flex cursor-pointer items-center gap-3">
                    <input v-model="form.type" type="radio" name="pd-type" value="LATE_ARRIVAL" class="sr-only" />
                    <span class="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--pd-primary)]">
                      <span v-if="form.type === 'LATE_ARRIVAL'" class="h-2.5 w-2.5 rounded-full bg-[var(--pd-primary)]" />
                    </span>
                    <span class="text-[16px] text-[var(--pd-text)]">Late Arrival</span>
                  </label>
                  <label class="inline-flex cursor-pointer items-center gap-3">
                    <input v-model="form.type" type="radio" name="pd-type" value="LEAVE_EARLY" class="sr-only" />
                    <span class="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--pd-primary)]">
                      <span v-if="form.type === 'LEAVE_EARLY'" class="h-2.5 w-2.5 rounded-full bg-[var(--pd-primary)]" />
                    </span>
                    <span class="text-[16px] text-[var(--pd-text)]">Leave Early</span>
                  </label>
                </div>
              </fieldset>

              <div>
                <label for="pd-minutes" class="mb-2 block text-[16px] text-[var(--pd-label)]">{{ minutesLabel }} <span class="text-red-500">*</span></label>
                <div class="flex flex-wrap items-center gap-3">
                  <input
                    id="pd-minutes"
                    v-model.number="form.lateByMinutes"
                    type="number"
                    min="1"
                    :max="maxMinutes"
                    inputmode="numeric"
                    class="pd-field h-10 w-20 rounded-[var(--pd-radius)] border border-[var(--pd-border)] bg-white/5 px-3 text-[16px] text-[var(--pd-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--pd-focus)]"
                    @input="validateMinutes"
                  />
                  <span class="text-[16px] text-[var(--pd-text)]">minutes</span>
                </div>
                <p v-if="errors.lateByMinutes" class="mt-2 text-xs text-red-500">{{ errors.lateByMinutes }}</p>
              </div>

              <div>
                <label for="pd-note" class="mb-2 block text-[16px] text-[var(--pd-label)]">Note</label>
                <textarea
                  id="pd-note"
                  v-model="form.note"
                  rows="5"
                  maxlength="500"
                  class="pd-field min-h-[130px] w-full resize-y rounded-[var(--pd-radius)] border border-[var(--pd-border)] bg-white/5 px-3 py-2 text-[16px] text-[var(--pd-text)] placeholder:text-[var(--pd-placeholder)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--pd-focus)]"
                  placeholder="Add a note"
                />
                <div class="mt-1 text-right text-xs text-[var(--pd-muted)]">{{ (form.note || '').length }}/500</div>
              </div>

              <div>
                <label for="pd-notify" class="mb-2 block text-[16px] text-[var(--pd-label)]">Notify</label>
                <div v-if="selectedEmployees.length" class="mb-2 flex flex-wrap gap-2">
                  <span v-for="emp in selectedEmployees" :key="emp.id" class="inline-flex items-center gap-1 rounded-full border border-[var(--pd-border)] px-2 py-1 text-xs text-[var(--pd-text)]">
                    {{ emp.name }}
                    <button type="button" class="text-[var(--pd-muted)] hover:text-[var(--pd-text)]" :aria-label="`Remove ${emp.name}`" @click="removeEmployee(emp.id)">
                      <Icon name="lucide:x" class="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>
                <div class="relative">
                  <input
                    id="pd-notify"
                    v-model="notifyQuery"
                    type="text"
                    autocomplete="off"
                    placeholder="Search employee"
                    class="pd-field h-12 w-full rounded-[var(--pd-radius)] border border-[var(--pd-border)] bg-transparent px-3 text-[16px] text-[var(--pd-text)] placeholder:text-[var(--pd-placeholder)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--pd-focus)]"
                    @focus="onNotifyFocus"
                    @input="onNotifyInput"
                  />
                  <div v-if="notifyOpen" class="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-[var(--pd-radius)] border border-[var(--pd-border)] bg-[var(--pd-surface)] shadow-lg">
                    <div v-if="notifyLoading" class="px-3 py-2 text-sm text-[var(--pd-muted)]">Searching…</div>
                    <button
                      v-for="emp in notifyResults"
                      :key="emp.id"
                      type="button"
                      class="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5"
                      @mousedown.prevent="selectEmployee(emp)"
                    >
                      <span class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--pd-primary)]/15 text-xs font-semibold text-[var(--pd-primary)]">{{ initials(emp.name) }}</span>
                      <span class="min-w-0">
                        <span class="block truncate text-sm text-[var(--pd-text)]">{{ emp.name }}</span>
                        <span class="block truncate text-xs text-[var(--pd-muted)]">{{ emp.designation || 'Employee' }}</span>
                      </span>
                    </button>
                    <div v-if="!notifyLoading && !notifyResults.length" class="px-3 py-2 text-sm text-[var(--pd-muted)]">No employees found</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <footer class="shrink-0 border-t border-white/15 bg-[#0F1B2A]/80 px-5 py-4">
            <div class="flex justify-end gap-3">
              <button
                type="button"
                class="h-10 min-w-[96px] rounded-md border border-white/20 px-4 text-sm text-white/85 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                @click="onCloseAttempt"
              >
                Cancel
              </button>
              <button
                type="button"
                :disabled="!canSubmit || submitting"
                class="inline-flex h-10 min-w-[96px] items-center justify-center rounded-md bg-[var(--pd-primary)] px-4 text-sm font-semibold text-[#0d151c] transition hover:bg-[var(--pd-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                @click="submit"
              >
                <Icon v-if="submitting" name="lucide:loader-2" class="mr-2 h-4 w-4 animate-spin" />
                Request
              </button>
            </div>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  maxMinutes: { type: Number, default: 540 },
  initialDate: { type: String, default: '' },
  holidays: { type: Array, default: () => [] },
  weeklyOffDays: { type: Array, default: () => [0] }, // 0=Sun
})
const emit = defineEmits(['update:modelValue', 'submitted'])

const { $api } = useNuxtApp()
const toast = useToast()
const panelRef = ref(null)
const firstFieldRef = ref(null)
const submitting = ref(false)
const notifyQuery = ref('')
const notifyOpen = ref(false)
const notifyLoading = ref(false)
const notifyResults = ref([])
const selectedEmployees = ref([])
let notifyTimer

const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const form = reactive({ date: '', type: 'LATE_ARRIVAL', lateByMinutes: null, note: '' })
const errors = reactive({ date: '', lateByMinutes: '' })
const initialSnapshot = ref('')

const minutesLabel = computed(() => form.type === 'LEAVE_EARLY' ? 'Will leave early by' : 'Will come late by')
const isDirty = computed(() => JSON.stringify({ ...form, notify: selectedEmployees.value.map(e => e.id) }) !== initialSnapshot.value)
const canSubmit = computed(() => !!form.date && !errors.date && Number.isInteger(form.lateByMinutes) && form.lateByMinutes >= 1 && form.lateByMinutes <= props.maxMinutes && !errors.lateByMinutes)

watch(() => form.type, () => { errors.lateByMinutes = '' })

function snapshot() {
  initialSnapshot.value = JSON.stringify({ ...form, notify: selectedEmployees.value.map(e => e.id) })
}

function reset() {
  form.date = props.initialDate || ''
  form.type = 'LATE_ARRIVAL'
  form.lateByMinutes = null
  form.note = ''
  errors.date = ''
  errors.lateByMinutes = ''
  notifyQuery.value = ''
  notifyResults.value = []
  selectedEmployees.value = []
  notifyOpen.value = false
  snapshot()
}

watch(() => props.modelValue, async (open) => {
  if (open) {
    reset()
    await nextTick()
    firstFieldRef.value?.focus?.()
  }
})

function isNonWorkingDay(dateKey) {
  if (!dateKey) return false
  if (props.holidays.includes(dateKey)) return true
  const d = new Date(`${dateKey}T00:00:00`)
  return props.weeklyOffDays.includes(d.getDay())
}

function validateDate() {
  errors.date = ''
  if (!form.date) { errors.date = 'Select a date'; return false }
  if (isNonWorkingDay(form.date)) { errors.date = 'Select a working day'; return false }
  return true
}

function validateMinutes() {
  const v = Number(form.lateByMinutes)
  if (!Number.isInteger(v) || v < 1 || v > props.maxMinutes) {
    errors.lateByMinutes = `Enter minutes between 1 and ${props.maxMinutes}`
    return false
  }
  errors.lateByMinutes = ''
  return true
}

function onBackdrop() { onCloseAttempt() }

function onCloseAttempt() {
  if (submitting.value) return
  if (isDirty.value && !window.confirm('Discard changes?')) return
  emit('update:modelValue', false)
}

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase() || '').join('')
}

function onNotifyFocus() { notifyOpen.value = true; if (notifyQuery.value.trim()) searchEmployees(notifyQuery.value) }
function onNotifyInput() {
  notifyOpen.value = true
  clearTimeout(notifyTimer)
  notifyTimer = setTimeout(() => searchEmployees(notifyQuery.value), 300)
}

const mockEmployees = [
  { id: 'mock-1', name: 'Anita Sharma', designation: 'HR Manager' },
  { id: 'mock-2', name: 'Rahul Verma', designation: 'Team Lead' },
  { id: 'mock-3', name: 'Priya Nair', designation: 'Software Engineer' },
]

async function searchEmployees(q) {
  const term = q.trim().toLowerCase()
  if (!term) { notifyResults.value = []; return }
  notifyLoading.value = true
  try {
    const { data } = await $api.get('/employees', { params: { search: q, limit: 8 } }).catch(() => ({ data: {} }))
    const list = data?.employees || data?.data || []
    const mapped = list.map((e) => ({
      id: e.id || e._id,
      name: e.full_name || [e.first_name, e.last_name].filter(Boolean).join(' ') || e.name || 'Employee',
      designation: e.designation_name || e.designation?.name || e.role || '',
    }))
    const fallback = mapped.length ? mapped : mockEmployees.filter(e => e.name.toLowerCase().includes(term))
    notifyResults.value = fallback.filter((e) => !selectedEmployees.value.some(s => s.id === e.id))
  } catch {
    notifyResults.value = mockEmployees.filter(e => e.name.toLowerCase().includes(term) && !selectedEmployees.value.some(s => s.id === e.id))
  } finally {
    notifyLoading.value = false
  }
}

function selectEmployee(emp) {
  if (!selectedEmployees.value.some(e => e.id === emp.id)) selectedEmployees.value.push(emp)
  notifyQuery.value = ''
  notifyResults.value = []
  notifyOpen.value = false
}

function removeEmployee(id) {
  selectedEmployees.value = selectedEmployees.value.filter(e => e.id !== id)
}

async function submit() {
  const okDate = validateDate()
  const okMinutes = validateMinutes()
  if (!okDate || !okMinutes || submitting.value) return
  submitting.value = true
  try {
    const payload = {
      date: form.date,
      type: form.type,
      lateByMinutes: Number(form.lateByMinutes),
      note: (form.note || '').trim(),
      notifyEmployeeIds: selectedEmployees.value.map(e => e.id),
    }
    const { data } = await $api.post('/attendance/partial-day-requests', payload)
    const sentForApproval = data?.approval_started !== false
    toast.success({
      title: 'Partial day request submitted',
      message: sentForApproval ? 'Your request was submitted for approval.' : 'Your request was submitted. HR will review it.',
      timeout: 2500,
    })
    emit('submitted', payload)
    emit('update:modelValue', false)
  } catch (err) {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || 'Could not submit request'
    if (/already exists|duplicate/i.test(msg)) {
      errors.date = 'A partial day request already exists for this date'
      toast.error({ title: 'Request failed', message: 'A partial day request already exists for this date.', timeout: 3500 })
    } else {
      toast.error({ title: 'Request failed', message: msg, timeout: 3500 })
    }
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.pd-slide-enter-active, .pd-slide-leave-active { transition: opacity .2s ease; }
.pd-slide-enter-active .pd-drawer, .pd-slide-leave-active .pd-drawer { transition: transform .2s ease; }
.pd-slide-enter-from, .pd-slide-leave-to { opacity: 0; }
.pd-slide-enter-from .pd-drawer, .pd-slide-leave-to .pd-drawer { transform: translateX(100%); }
.pd-field::placeholder { color: var(--pd-placeholder); }
.pd-drawer {
  --pd-surface: transparent;
  --pd-text: #e8edf3;
  --pd-muted: #9fb0c3;
  --pd-label: #e8edf3;
  --pd-border: rgba(255,255,255,.2);
  --pd-divider: rgba(255,255,255,.12);
  --pd-placeholder: #9fb0c3;
}
</style>
