<template>
  <Teleport to="body">
    <Transition name="od-slide">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[150] flex justify-end bg-black/45"
        role="presentation"
        @click.self="onCloseAttempt"
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="od-title"
          class="od-drawer flex h-[100dvh] w-full max-w-[460px] flex-col bg-[#1c2b3a]/95 backdrop-blur-2xl border-l border-white/20 text-white shadow-[-16px_0_48px_rgba(0,0,0,.45)]"
        >
          <header class="shrink-0 border-b border-white/10 px-6 py-5">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 id="od-title" class="text-[22px] font-normal leading-tight">Request On Duty</h2>
                <p class="mt-1 text-xs text-white/50">Apply for an on-duty day. Your reporting manager or HR will review it.</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                class="rounded p-1 text-white/60 transition hover:text-white"
                @click="onCloseAttempt"
              >
                <Icon name="lucide:x" class="h-6 w-6" />
              </button>
            </div>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div v-if="loadingPolicy" class="space-y-3 animate-pulse">
              <div v-for="i in 4" :key="i" class="h-4 w-full rounded bg-white/10" />
            </div>

            <div v-else class="flex flex-col gap-5">
              <div v-if="policyError" class="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {{ policyError }}
              </div>
              <div v-else-if="policyWarning" class="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {{ policyWarning }}
              </div>

              <div>
                <label for="od-date" class="mb-2 block text-sm text-white/80">Date <span class="text-red-400">*</span></label>
                <div class="relative max-w-[220px]">
                  <input
                    id="od-date"
                    v-model="form.date"
                    type="date"
                    :min="todayKey"
                    :max="maxDateKey"
                    class="h-10 w-full rounded-lg border border-white/20 bg-white/5 px-3 pr-9 text-sm text-white [color-scheme:dark] focus:outline-none focus:ring-1 focus:ring-[#4aff7a]"
                  />
                  <Icon name="lucide:calendar" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                </div>
                <p v-if="errors.date" class="mt-1.5 text-xs text-rose-300">{{ errors.date }}</p>
              </div>

              <div>
                <p class="mb-2 text-sm text-white/80">Duration <span class="text-red-400">*</span></p>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="option in durationOptions"
                    :key="option.value"
                    type="button"
                    class="rounded-lg border px-3 py-1.5 text-xs font-medium transition"
                    :class="form.duration === option.value
                      ? 'border-[#4aff7a] bg-[#4aff7a]/15 text-white'
                      : 'border-white/15 bg-white/5 text-white/60 hover:text-white'"
                    :disabled="option.disabled"
                    @click="form.duration = option.value"
                  >
                    {{ option.label }}
                  </button>
                </div>
              </div>

              <div v-if="form.duration === 'HALF_DAY'">
                <p class="mb-2 text-sm text-white/80">Which half?</p>
                <div class="flex gap-2">
                  <button
                    v-for="option in halfDayOptions"
                    :key="option.value"
                    type="button"
                    class="rounded-lg border px-3 py-1.5 text-xs font-medium transition"
                    :class="form.halfDaySession === option.value
                      ? 'border-[#4aff7a] bg-[#4aff7a]/15 text-white'
                      : 'border-white/15 bg-white/5 text-white/60 hover:text-white'"
                    @click="form.halfDaySession = option.value"
                  >
                    {{ option.label }}
                  </button>
                </div>
              </div>

              <div v-if="form.duration === 'HOURLY'" class="grid grid-cols-2 gap-3">
                <div>
                  <label for="od-start" class="mb-2 block text-sm text-white/80">From <span class="text-red-400">*</span></label>
                  <input id="od-start" v-model="form.startTime" type="time" class="h-10 w-full rounded-lg border border-white/20 bg-white/5 px-3 text-sm text-white [color-scheme:dark] focus:outline-none focus:ring-1 focus:ring-[#4aff7a]" />
                </div>
                <div>
                  <label for="od-end" class="mb-2 block text-sm text-white/80">To <span class="text-red-400">*</span></label>
                  <input id="od-end" v-model="form.endTime" type="time" class="h-10 w-full rounded-lg border border-white/20 bg-white/5 px-3 text-sm text-white [color-scheme:dark] focus:outline-none focus:ring-1 focus:ring-[#4aff7a]" />
                </div>
                <p v-if="errors.time" class="col-span-2 -mt-2 text-xs text-rose-300">{{ errors.time }}</p>
              </div>

              <div>
                <label for="od-reason" class="mb-2 block text-sm text-white/80">Reason <span class="text-red-400">*</span></label>
                <div v-if="reasons.length" class="mb-2 flex flex-wrap gap-1.5">
                  <button
                    v-for="reason in reasons"
                    :key="reason"
                    type="button"
                    class="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-white/60 transition hover:border-white/30 hover:text-white"
                    @click="form.reason = reason"
                  >
                    {{ reason }}
                  </button>
                </div>
                <textarea
                  id="od-reason"
                  v-model="form.reason"
                  rows="3"
                  maxlength="500"
                  placeholder="Why are you on duty?"
                  class="w-full resize-y rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#4aff7a]"
                />
                <p v-if="errors.reason" class="mt-1.5 text-xs text-rose-300">{{ errors.reason }}</p>
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label for="od-purpose" class="mb-2 block text-sm text-white/80">Purpose</label>
                  <input id="od-purpose" v-model="form.purpose" type="text" maxlength="200" placeholder="e.g. Client demo" class="h-10 w-full rounded-lg border border-white/20 bg-white/5 px-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#4aff7a]" />
                </div>
                <div>
                  <label for="od-location" class="mb-2 block text-sm text-white/80">Location</label>
                  <input id="od-location" v-model="form.location" type="text" maxlength="200" placeholder="e.g. Client office" class="h-10 w-full rounded-lg border border-white/20 bg-white/5 px-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#4aff7a]" />
                </div>
              </div>

              <p v-if="submitError" class="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{{ submitError }}</p>
            </div>
          </div>

          <footer class="shrink-0 border-t border-white/10 px-6 py-4">
            <div class="flex justify-end gap-3">
              <button type="button" class="h-10 min-w-[100px] rounded-lg border border-white/20 px-4 text-sm text-white/80 transition hover:bg-white/5" @click="onCloseAttempt">
                Cancel
              </button>
              <button
                type="button"
                :disabled="!canSubmit || submitting"
                class="inline-flex h-10 min-w-[120px] items-center justify-center rounded-lg bg-[#4aff7a] px-4 text-sm font-medium text-[#0d151c] transition hover:bg-[#3ad967] disabled:cursor-not-allowed disabled:opacity-50"
                @click="submit"
              >
                <Icon v-if="submitting" name="lucide:loader-2" class="mr-2 h-4 w-4 animate-spin" />
                Submit request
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
import { useAuthStore } from '~/stores/shared/auth.store'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  employeeId: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'submitted'])

const { $api } = useNuxtApp()
const toast = useToast()
const auth = useAuthStore()
const route = useRoute()

const loadingPolicy = ref(false)
const policyError = ref('')
const policyWarning = ref('')
const submitting = ref(false)
const submitError = ref('')
const reasons = ref([])
const allowHalfDay = ref(true)
const allowHourly = ref(false)
const reasonRequired = ref(true)
const windowDays = ref(90)

const todayKey = new Date().toLocaleDateString('en-CA')
const maxDateKey = ref(new Date(Date.now() + 90 * 86400000).toLocaleDateString('en-CA'))

const form = reactive({
  date: todayKey,
  duration: 'FULL_DAY',
  halfDaySession: 'FIRST_HALF',
  startTime: '09:30',
  endTime: '18:30',
  reason: '',
  purpose: '',
  location: '',
})
const errors = reactive({ date: '', reason: '', time: '' })

const durationOptions = computed(() => [
  { value: 'FULL_DAY', label: 'Full day', disabled: false },
  { value: 'HALF_DAY', label: 'Half day', disabled: !allowHalfDay.value },
  { value: 'HOURLY', label: 'Hourly', disabled: !allowHourly.value },
])
const halfDayOptions = [
  { value: 'FIRST_HALF', label: 'First half' },
  { value: 'SECOND_HALF', label: 'Second half' },
]

const canSubmit = computed(() => !policyError.value && !!form.date && !!form.reason.trim() && !errors.date && !errors.reason && !errors.time)

function reset() {
  form.date = todayKey
  form.duration = 'FULL_DAY'
  form.halfDaySession = 'FIRST_HALF'
  form.startTime = '09:30'
  form.endTime = '18:30'
  form.reason = ''
  form.purpose = ''
  form.location = ''
  errors.date = ''
  errors.reason = ''
  errors.time = ''
  submitError.value = ''
}

function validate() {
  errors.date = ''
  errors.reason = ''
  errors.time = ''
  if (!form.date) errors.date = 'Select a date'
  if (reasonRequired.value && !form.reason.trim()) errors.reason = 'A reason is required'
  if (form.duration === 'HOURLY') {
    if (!form.startTime || !form.endTime) errors.time = 'Select start and end time'
    else if (form.endTime <= form.startTime) errors.time = 'End time must be after start time'
  }
  return !errors.date && !errors.reason && !errors.time
}

async function loadPolicy() {
  loadingPolicy.value = true
  policyError.value = ''
  policyWarning.value = ''
  try {
    const employeeId = props.employeeId || route?.params?.employee || auth.employee || auth.user?.id || ''
    if (!employeeId) { return }
    const { data } = await $api.get('/time-tracking-policies/resolve', {
      params: { employee_id: employeeId },
    })
    let remote = data?.policy?.remote_json || {}
    if (typeof remote === 'string') {
      try { remote = JSON.parse(remote) } catch { remote = {} }
    }
    if (remote.onDuty !== true) {
      policyError.value = 'On-Duty is not enabled for your organization. Please contact HR.'
    }
    allowHalfDay.value = remote.onDutyHalfDay !== false
    allowHourly.value = remote.onDutyHourly === true
    reasonRequired.value = remote.onDutyReasonRequired !== false
    reasons.value = Array.isArray(remote.onDutyReasons) ? remote.onDutyReasons : []
    if (remote.onDutyApplicationWindowEnabled === true) {
      windowDays.value = Math.max(1, Number(remote.onDutyApplicationWindowDays) || 1)
      maxDateKey.value = new Date(Date.now() + windowDays.value * 86400000).toLocaleDateString('en-CA')
    } else {
      maxDateKey.value = new Date(Date.now() + 90 * 86400000).toLocaleDateString('en-CA')
    }
    if (!allowHalfDay.value && form.duration === 'HALF_DAY') form.duration = 'FULL_DAY'
    if (!allowHourly.value && form.duration === 'HOURLY') form.duration = 'FULL_DAY'
  } catch (err) {
    console.warn('[OnDutyDrawer] policy resolve failed', err?.response?.data || err?.message)
    policyWarning.value = ''
  } finally {
    loadingPolicy.value = false
  }
}

watch(() => props.modelValue, async (open) => {
  if (open) {
    reset()
    await loadPolicy()
    await nextTick()
  }
})

function onCloseAttempt() {
  if (submitting.value) return
  emit('update:modelValue', false)
}

async function submit() {
  if (submitting.value) return
  if (!validate()) return
  submitting.value = true
  submitError.value = ''
  try {
    const payload = {
      date: form.date,
      duration: form.duration,
      reason: form.reason.trim(),
      purpose: form.purpose.trim(),
      location: form.location.trim(),
    }
    if (form.duration === 'HALF_DAY') payload.half_day_session = form.halfDaySession
    if (form.duration === 'HOURLY') {
      payload.start_time = form.startTime
      payload.end_time = form.endTime
    }
    const { data } = await $api.post('/attendance/on-duty', payload)
    const sentForApproval = data?.approval_started !== false
    toast.success({
      title: 'On-Duty request submitted',
      message: sentForApproval ? 'Your request was sent for approval.' : 'Your request was submitted. HR will review it.',
      timeout: 2500,
    })
    emit('submitted', data?.on_duty || payload)
    emit('update:modelValue', false)
  } catch (err) {
    const message = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Could not submit request'
    submitError.value = message
    if (/already exists|duplicate/i.test(message)) errors.date = 'An On-Duty request already exists for this date'
    toast.error({ title: 'Request failed', message, timeout: 3500 })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.od-slide-enter-active, .od-slide-leave-active { transition: opacity .2s ease; }
.od-slide-enter-active .od-drawer, .od-slide-leave-active .od-drawer { transition: transform .2s ease; }
.od-slide-enter-from, .od-slide-leave-to { opacity: 0; }
.od-slide-enter-from .od-drawer, .od-slide-leave-to .od-drawer { transform: translateX(100%); }
</style>
