<template>
  <UiSidebarModal v-model="open" width="min(1100px, 100vw)" :opaque="true">
    <template #title>Attendance Policy</template>
    <template #subtitle>Penalization and time tracking rules applied to you</template>

    <div class="flex flex-col gap-5 pb-10" data-testid="employee-attendance-policy">
      <!-- Tabs -->
      <div class="flex gap-1 border-b border-white/10" data-testid="policy-tabs">
        <button type="button"
          class="relative px-4 py-2.5 text-sm font-medium border-b-2 transition-colors"
          :class="tab === 'penalization' ? 'text-white border-[#4aff7a]' : 'text-white/55 border-transparent hover:text-white/80'"
          data-testid="policy-tab-penalization" @click="tab = 'penalization'">
          Penalisation Policy
        </button>
        <button type="button"
          class="relative px-4 py-2.5 text-sm font-medium border-b-2 transition-colors"
          :class="tab === 'time-tracking' ? 'text-white border-[#4aff7a]' : 'text-white/55 border-transparent hover:text-white/80'"
          data-testid="policy-tab-time-tracking" @click="tab = 'time-tracking'">
          Time tracking policy
        </button>
      </div>

      <!-- Penalisation Policy -->
      <section v-if="tab === 'penalization'" class="flex flex-col gap-4" data-testid="policy-panel-penalization">
        <div v-if="loading" class="flex flex-col gap-3" data-testid="policy-loading">
          <div v-for="i in 4" :key="i" class="h-20 rounded-xl bg-white/10 animate-pulse" />
        </div>

        <div v-else-if="error" class="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {{ error }}
        </div>

        <div v-else-if="!penalisationPolicy" class="rounded-xl border border-white/15 bg-white/5 px-4 py-8 text-center text-sm text-white/55">
          No penalisation policy is assigned to you.
        </div>

        <div v-else class="flex flex-col gap-4" data-testid="policy-pen-content">
          <p class="text-sm text-white/55">Below are the details of your Penalisation Policy</p>
          <div class="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
            <div class="text-[10px] uppercase tracking-wider text-white/45">Effective date</div>
            <div class="text-sm text-white/85 mt-0.5">{{ penalisationPolicy.effectiveDate }}</div>
          </div>

          <!-- No Attendance -->
          <div v-if="penalisationPolicy.noAttendance" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">No Attendance</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p class="m-0">
                You will be penalized {{ penalisationPolicy.noAttendance.lopDays }} day(s) of Unpaid Leave(Loss of Pay) for every single missing attendance day
              </p>
              <div v-if="penalisationPolicy.noAttendance.bufferDays != null" :class="infoBoxClass">
                You have a buffer period of {{ penalisationPolicy.noAttendance.bufferDays }} day(s) to regularize your attendance before the penalization happens.
              </div>
            </div>
          </div>

          <!-- Late Arrival -->
          <div v-if="penalisationPolicy.lateArrival" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">Late Arrival</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p v-if="!penalisationPolicy.lateArrival.penalized" class="m-0">
                You won't be penalized for any late arrival incidents.
              </p>
              <template v-else>
                <p class="m-0">You will be penalized for late arrival incidents as per the rules below:</p>
                <ul class="m-0 space-y-2 pl-5" style="list-style-type: circle">
                  <li v-for="(rule, i) in (penalisationPolicy.lateArrival.rules || [])" :key="i">
                    <strong class="font-medium text-white/95">{{ rule.lopDays }} day(s) of Unpaid Leave (Loss of Pay)</strong>
                    deduction if you arrive late by <strong class="font-medium text-white/95">more than {{ rule.afterMinutes }} minutes</strong>.
                  </li>
                </ul>
              </template>
            </div>
          </div>

          <!-- Work Hours -->
          <div v-if="penalisationPolicy.workHours" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">Work Hours</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p class="m-0">You will be penalized, in following manner, based on the shortage of gross hours in a day:</p>
              <ul class="m-0 space-y-2 pl-5" style="list-style-type: circle">
                <li v-for="(rule, i) in (penalisationPolicy.workHours.rules || [])" :key="i">
                  <strong class="font-medium text-white/95">{{ rule.lopDays }} day(s) of Unpaid Leave (Loss of Pay)</strong>
                  deduction if average gross hours in a day, is <strong class="font-medium text-white/95">less than {{ rule.belowPercent }} % of shift hours</strong>.
                </li>
              </ul>
              <p class="m-0">In case you have both Late Arrival and Work Hour penalization for the same day, penalization for only Shortage Of work hours will apply.</p>
              <div v-if="penalisationPolicy.workHours.bufferDays != null" :class="infoBoxClass">
                You have a buffer period of {{ penalisationPolicy.workHours.bufferDays }} day(s) to regularize your attendance before the penalization happens.
              </div>
            </div>
          </div>

          <!-- Missing Swipes -->
          <div v-if="penalisationPolicy.missingSwipes" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">Missing Swipes</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p v-if="!penalisationPolicy.missingSwipes.penalized" class="m-0">
                There is no penalization for Missing Swipes, but it is recommended to regularize your attendance.
              </p>
              <p v-else class="m-0">
                You will be penalized for missing swipe incidents as per the configured rules.
              </p>
              <p class="m-0">In case of missing swipe, you will be penalized for shortage of work hours.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Time Tracking Policy -->
      <section v-else class="flex flex-col gap-4" data-testid="policy-panel-time-tracking">
        <div class="flex flex-col gap-4" data-testid="policy-ttp-content">
          <p class="text-sm text-white/55">Below are the details of time tracking policy assigned to you</p>

          <div v-if="showBioHeading" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">Bio-Metric &amp; Web Clock-In</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p v-if="timeTrackingPolicy.biometric" class="m-0">
                Your attendance is automatically tracked using biometric device(s)
              </p>
              <p v-if="timeTrackingPolicy.webClockIn" class="m-0">
                Your attendance is tracked using web clock-in, i.e you have to log in to {{ timeTrackingPolicy.appName }} website and mark your attendance (Browser Only).
              </p>
            </div>
          </div>

          <div v-if="showRemoteHeading" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">Work from Home (WFH) &amp; On-duty (OD)</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p v-if="wfhEnabled" class="m-0">You can request for {{ wfhKinds }} WFH</p>
              <p v-if="wfhEnabled" class="m-0">
                You are required to clock-in/out when doing WFH. In case of late clock-in, no clock-in, or less effective/gross hours clocked, the system will penalise based on penalisation policy assigned to you.
              </p>
              <div v-if="timeTrackingPolicy.wfh.approvalRequired" :class="infoBoxClass">
                Approval is required for all WFH requests.
              </div>
              <p v-if="timeTrackingPolicy.od.allowedOnHolidaysAndWeeklyOffs === false" class="m-0">
                You cannot apply for OD on <strong class="font-medium text-white/95">Holidays &amp; Weekly Offs</strong>.
              </p>
              <p v-if="odEnabled" class="m-0">You can request for {{ odKinds }} OD.</p>
              <p v-if="timeTrackingPolicy.od.pastDatesTill" class="m-0">
                You are allowed to raise OD request for past dates of current month till <strong class="font-medium text-white/95">{{ timeTrackingPolicy.od.pastDatesTill }}</strong> .
              </p>
              <p v-if="timeTrackingPolicy.od.pastDays" class="m-0">
                You are allowed to raise OD request for past <strong class="font-medium text-white/95">{{ timeTrackingPolicy.od.pastDays }} day(s)</strong>.
              </p>
              <div v-if="timeTrackingPolicy.od.approvalRequired" :class="infoBoxClass">
                Approval is required for all OD requests.
              </div>
            </div>
          </div>

          <div v-if="showRegHeading" class="rounded-xl border border-white/15 bg-white/5 px-4 py-4">
            <h3 :class="headingClass">Regularization &amp; Partial Day</h3>
            <div class="space-y-3 text-sm leading-6 text-white/75">
              <p v-if="timeTrackingPolicy.regularization.timesPerMonth" class="m-0">
                In case of attendance discrepancy, you are allowed to adjust attendance logs , <strong class="font-medium text-white/95">{{ timeTrackingPolicy.regularization.timesPerMonth }} time(s) in a Month</strong> .
              </p>
              <p v-if="timeTrackingPolicy.regularization.pastDays" class="m-0">
                You are allowed to raise adjustment request for past <strong class="font-medium text-white/95">{{ timeTrackingPolicy.regularization.pastDays }} day(s)</strong>.
              </p>

              <template v-if="partialDay">
                <p class="m-0">
                  You are allowed to apply for below partial work day request(s), based on number of instances in given period
                </p>
                <div v-if="partialDay.instancesPerMonth" :class="infoBoxClass">
                  {{ partialDay.instancesPerMonth }} instances of partial day(s) are allowed in a Month.
                </div>
                <ul v-if="partialDay.lateArrivalMinutes || partialDay.earlyLeavingMinutes"
                  class="m-0 space-y-2 pl-5" style="list-style-type: circle">
                  <li v-if="partialDay.lateArrivalMinutes">
                    Late Arrival: You are allowed to request for {{ partialDay.lateArrivalMinutes }} minutes (each instance) of late arrival (after shift start time)
                  </li>
                  <li v-if="partialDay.earlyLeavingMinutes">
                    Early Leaving: You are allowed to request for {{ partialDay.earlyLeavingMinutes }} minutes (each instance) of early leaving (before shift end time)
                  </li>
                </ul>
                <p v-if="partialDay.notSoonerThanDays" class="m-0">
                  Partial day request <strong class="font-medium text-white">cannot be made sooner than {{ partialDay.notSoonerThanDays }} day(s)</strong> .
                </p>
                <div v-if="timeTrackingPolicy.regularization.approvalRequired" :class="infoBoxClass">
                  Approval is required for all Attendance Adjustment / Partial Day requests.
                </div>
              </template>
            </div>
          </div>
        </div>
      </section>
    </div>

    <template #footer>
      <UiButton color="#fff" text="Close" size="sm" @click="open = false" />
    </template>
  </UiSidebarModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useAuthStore } from '~/stores/shared/auth.store'

const props = defineProps({ modelValue: { type: Boolean, default: false }, employeeId: { type: String, default: '' } })
const emit = defineEmits(['update:modelValue'])

const open = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
})

const tab = ref('penalization')
const loading = ref(false)
const error = ref('')

const auth = useAuthStore()
const { $api } = useNuxtApp()

// Shared Keka-style classes used by both tabs
const headingClass = 'm-0 mb-3 text-base font-semibold text-white/90'
const infoBoxClass = 'rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-2.5 text-sm text-sky-100/90'

// --- Penalisation Policy data -------------------------------------------------
const penalisationPolicy = reactive({
  effectiveDate: '12 Nov 2025',
  noAttendance: { lopDays: 1, bufferDays: 3 },
  lateArrival: { penalized: false, rules: [] },
  workHours: {
    rules: [
      { lopDays: 0.5, belowPercent: 98 },
      { lopDays: 1, belowPercent: 55.56 },
    ],
    bufferDays: 3,
  },
  missingSwipes: { penalized: false },
})

function formatEffectiveDate(value) {
  if (!value) return penalisationPolicy.effectiveDate
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function applyPenalisationFromApi(policy) {
  if (!policy) { penalisationPolicy.noAttendance = null; penalisationPolicy.lateArrival = null; penalisationPolicy.workHours = null; penalisationPolicy.missingSwipes = null; return }
  penalisationPolicy.noAttendance = { lopDays: 1, bufferDays: 3 }
  penalisationPolicy.lateArrival = { penalized: false, rules: [] }
  penalisationPolicy.workHours = { rules: [], bufferDays: 3 }
  penalisationPolicy.missingSwipes = { penalized: false }
  penalisationPolicy.effectiveDate = formatEffectiveDate(policy.effective_from || policy.effectiveFrom || penalisationPolicy.effectiveDate)
  const rules = policy.rules || {}
  const bufferDays = Number(policy.buffer_days ?? policy.bufferDays ?? penalisationPolicy.workHours?.bufferDays ?? 3)

  const noAtt = rules.NO_ATTENDANCE
  if (noAtt) {
    penalisationPolicy.noAttendance = noAtt.enabled ? { lopDays: Number(noAtt.deductDays ?? 1), bufferDays } : null
  }

  const late = rules.LATE_ARRIVAL
  if (late) {
    penalisationPolicy.lateArrival = late.enabled
      ? { penalized: true, rules: Array.isArray(late.rules) ? late.rules : (late.slabs || []) }
      : { penalized: false, rules: [] }
  }

  const wh = rules.WORK_HOURS_SHORTAGE
  if (wh) {
    const slabs = Array.isArray(wh.slabs) && wh.slabs.length ? wh.slabs : penalisationPolicy.workHours.rules
    penalisationPolicy.workHours = wh.enabled ? {
      rules: slabs.map((s) => ({ lopDays: Number(s.deductDays ?? s.lopDays ?? 0), belowPercent: Number(s.lessThanPercent ?? s.belowPercent ?? 0) })),
      bufferDays,
    } : null
  }

  const ms = rules.MISSING_ATTENDANCE_LOGS
  if (ms) {
    penalisationPolicy.missingSwipes = { penalized: !!ms.enabled }
  }
}

// --- Time tracking policy data -------------------------------------------------
const timeTrackingPolicy = reactive({
  appName: 'Keka',
  biometric: true,
  webClockIn: true,
  wfh: { fullDay: true, halfDay: true, approvalRequired: true },
  od: {
    fullDay: true,
    halfDay: true,
    allowedOnHolidaysAndWeeklyOffs: false,
    pastDatesTill: 'last day of current month',
    pastDays: 7,
    approvalRequired: true,
  },
  regularization: {
    timesPerMonth: 3,
    pastDays: 3,
    partialDay: {
      instancesPerMonth: 2,
      lateArrivalMinutes: 30,
      earlyLeavingMinutes: 30,
      notSoonerThanDays: 1,
    },
    approvalRequired: true,
  },
})

const wfhEnabled = computed(() => Boolean(timeTrackingPolicy.wfh.fullDay || timeTrackingPolicy.wfh.halfDay))
const wfhKinds = computed(() =>
  [timeTrackingPolicy.wfh.fullDay ? 'full day' : '', timeTrackingPolicy.wfh.halfDay ? 'half-day' : '']
    .filter(Boolean)
    .join(', ')
)
const odEnabled = computed(() => Boolean(timeTrackingPolicy.od.fullDay || timeTrackingPolicy.od.halfDay))
const odKinds = computed(() =>
  [timeTrackingPolicy.od.fullDay ? 'full day' : '', timeTrackingPolicy.od.halfDay ? 'half-day' : '']
    .filter(Boolean)
    .join(', ')
)
const partialDay = computed(() => timeTrackingPolicy.regularization.partialDay || null)
const showBioHeading = computed(() => Boolean(timeTrackingPolicy.biometric || timeTrackingPolicy.webClockIn))
const showRemoteHeading = computed(() =>
  Boolean(
    wfhEnabled.value ||
      timeTrackingPolicy.wfh.approvalRequired ||
      timeTrackingPolicy.od.allowedOnHolidaysAndWeeklyOffs === false ||
      odEnabled.value ||
      timeTrackingPolicy.od.pastDatesTill ||
      timeTrackingPolicy.od.pastDays ||
      timeTrackingPolicy.od.approvalRequired
  )
)
const showRegHeading = computed(() =>
  Boolean(timeTrackingPolicy.regularization.timesPerMonth || timeTrackingPolicy.regularization.pastDays || partialDay.value)
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const employeeId = props.employeeId || auth.employee || auth.user?.id || ''
    if (!employeeId) { error.value = 'Employee not found for policy.'; return }
    const { data: pen } = await $api.get('/attendance/my-penalization-policy', { params: { employee_id: employeeId } })
    applyPenalisationFromApi(pen?.policy || null)
  } catch (err) {
    error.value = err?.response?.data?.error || err?.message || 'Could not load attendance policy'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) {
      tab.value = 'penalization'
      load()
    }
  }
)
</script>
