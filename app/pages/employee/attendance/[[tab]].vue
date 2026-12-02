<template>
    <div class="text-white">
        <div class="max-w-full grid grid-cols-1 mx-auto p-2 space-y-2">

            <!-- Header -->
            <div class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div class="w-full md:w-1/2">
                    <p class="text-xs uppercase tracking-[0.3em] text-white/40 font-semibold">
                        HRMS
                    </p>
                    <h1 class="text-2xl md:text-3xl font-semibold">
                        Attendance
                    </h1>
                    <p class="text-xs text-white/60 mt-1">
                        View all check-ins, check-outs, work durations and audit logs.
                    </p>
                </div>
            </div>

            <!-- Persistent parent: Timings + Actions (stay mounted across tabs) -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
                <AttendanceTimings :shift="timingShift" :loading="timingLoading" class="h-full" />
                <AttendanceActions class="h-full" :remote-flags="remoteFlags" @quick-action="onQuickAction" />
            </div>

            <!-- Tab navigation (ProfileTabs pattern) -->
            <AttendanceTabs :active="activeTab" @change="setTab" />

            <!-- Tab content — parent cards above stay mounted -->
            <div class="tab-content">
                <template v-if="activeTab === 'logs'">
                    <!-- Period bar: selected month+year (left) | filters (right) -->
                    <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mt-4"
                        data-testid="log-period-bar">
                        <div class="shrink-0">
                            <p class="text-[11px] uppercase tracking-[0.2em] text-white/40 font-semibold mb-0.5">
                                Selected period
                            </p>
                            <p class="text-lg md:text-xl font-semibold text-white" data-testid="selected-period-label">
                                {{ selectedPeriodLabel }}
                            </p>
                        </div>
                        <div class="flex flex-wrap items-center justify-start md:justify-end gap-2.5"
                            data-testid="log-period-filters">
                            <button v-for="p in periodFilters" :key="p.id" type="button" data-testid="log-period"
                                :data-period="p.id" @click="selectedPeriod = p.id"
                                class="px-4 py-2 text-sm font-semibold uppercase tracking-wider rounded-xl border transition"
                                :class="selectedPeriod === p.id
                                    ? 'text-white bg-white/10 border-[#4aff7a]'
                                    : 'text-white/55 bg-white/5 border-white/10 hover:text-white/85 hover:bg-white/10'">
                                {{ p.label }}
                            </button>
                        </div>
                    </div>

                    <!-- Attendance List (dynamic: attendance records + raw punches) -->
                    <div class="rounded-lg bg-white/10 border border-white/20 backdrop-blur-2xl shadow-[0_18px_60px_rgba(0,0,0,0.85)] overflow-hidden mt-2">
                        <div v-if="logsError"
                            class="px-4 py-2.5 text-sm text-rose-300 bg-rose-500/10 border-b border-rose-400/20"
                            data-testid="attendance-logs-error">
                            {{ logsError }}
                        </div>
                        <div v-if="logsLoading" class="px-4 py-8 space-y-3 animate-pulse" data-testid="attendance-logs-loading">
                            <div v-for="i in 5" :key="i" class="h-4 w-full rounded bg-white/10" />
                        </div>
                        <div class="overflow-x-auto" v-show="!logsLoading">
                            <table v-if="logRows.length" class="w-full text-left border-collapse min-w-[720px]"
                                data-testid="attendance-logs-table">
                                <thead class="uppercase text-[11px] text-white/50 tracking-[0.18em] border-b border-white/10">
                                    <tr>
                                        <th class="px-4 py-3 w-40">Date</th>
                                        <th class="px-4 py-3">Effective Hours</th>
                                        <th class="px-4 py-3">Break Taken</th>
                                        <th class="px-4 py-3">Gross Hours</th>
                                        <th class="px-4 py-3">Arrival</th>
                                        <th class="px-4 py-3 w-16 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-white/5">
                                    <tr v-for="row in logRows" :key="row.id"
                                        class="hover:bg-white/5 transition">
                                        <td class="px-4 py-3 whitespace-nowrap">
                                            <span class="text-sm text-white/90">{{ row.date }}</span>
                                            <span v-if="row.isWeekOff"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white/10 text-white/60 border border-white/10">
                                                W-OFF
                                            </span>
                                            <span v-else-if="row.isLeave"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/20">
                                                LEAVE
                                            </span>
                                        </td>
                                        <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.effective }}</td>
                                        <td class="px-4 py-3 text-sm text-white/70">{{ row.breakTaken }}</td>
                                        <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.gross }}</td>
                                        <td class="px-4 py-3 text-sm">
                                            <span v-if="row.arrival.kind === 'late'"
                                                class="text-amber-400/90 font-medium">{{ row.arrival.label }}</span>
                                            <span v-else-if="row.arrival.kind === 'ontime'"
                                                class="inline-flex items-center gap-1 text-emerald-400/90 font-medium">
                                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                {{ row.arrival.label }}
                                            </span>
                                            <span v-else class="text-white/45">{{ row.arrival.label }}</span>
                                        </td>
                                        <td class="px-4 py-3 text-right relative">
                                            <button type="button" data-testid="row-actions" :data-row="row.id"
                                                :aria-label="'Actions for ' + row.date"
                                                class="p-1.5 rounded-lg text-white/55 hover:text-white hover:bg-white/10 transition"
                                                @click.stop="toggleRowMenu(row.id)">
                                                <Icon name="lucide:more-horizontal" class="w-5 h-5" />
                                            </button>
                                            <div v-if="openMenuId === row.id"
                                                class="absolute right-2 top-full z-30 mt-1 w-[320px] rounded-xl border border-white/15 bg-[#14161c] shadow-[0_16px_40px_rgba(0,0,0,0.55)] overflow-hidden text-left"
                                                data-testid="row-actions-menu" @click.stop>
                                                <div class="px-4 pt-3 pb-2 border-b border-white/10">
                                                    <p class="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold">
                                                        {{ row.date }}
                                                    </p>
                                                </div>
                                                <nav class="py-1.5" aria-label="Attendance row actions"
                                                    data-testid="row-action-buttons">
                                                    <button type="button" data-testid="action-regularize"
                                                        class="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.07] focus:outline-none focus-visible:bg-white/10"
                                                        @click="openRegularise(row)">
                                                        <span
                                                            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/15 text-brand-300">
                                                            <Icon name="lucide:clipboard-list" class="h-4 w-4" />
                                                        </span>
                                                        <span class="flex-1">
                                                            <span class="block text-sm font-medium text-white/85 group-hover:text-white">Regularize</span>
                                                            <span class="block text-[11px] text-white/40">Adjust logs for this day</span>
                                                        </span>
                                                        <Icon name="lucide:chevron-right"
                                                            class="h-4 w-4 text-white/25 group-hover:text-white/60 transition" />
                                                    </button>
                                                </nav>
                                                <div class="px-4 py-2.5 border-y border-white/10 bg-white/[0.03]">
                                                    <p class="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold">
                                                        Clock In / Clock Out Time
                                                    </p>
                                                </div>
                                                <ul class="px-3 py-3 space-y-2" data-testid="history-timeline">
                                                    <li class="flex items-center justify-between gap-2 text-sm">
                                                        <span class="flex items-center gap-2">
                                                            <span class="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-400" />
                                                            <span class="text-emerald-300/90 font-medium">Clock In</span>
                                                        </span>
                                                        <span class="font-mono text-xs text-white/70">{{ firstClockIn(row) || '—' }}</span>
                                                    </li>
                                                    <li class="flex items-center justify-between gap-2 text-sm">
                                                        <span class="flex items-center gap-2">
                                                            <span class="w-1.5 h-1.5 rounded-full shrink-0 bg-rose-400" />
                                                            <span class="text-rose-300/90 font-medium">Clock Out</span>
                                                        </span>
                                                        <span class="font-mono text-xs text-white/70">{{ lastClockOut(row) || '—' }}</span>
                                                    </li>
                                                </ul>
                                                <div class="border-t border-white/10 px-4 py-3 grid grid-cols-3 gap-3 text-sm">
                                                    <div>
                                                        <p class="text-white/40 text-[10px] uppercase tracking-wide">Total Gross</p>
                                                        <p class="font-medium" data-testid="history-total-gross">{{ row.historyTotalGross || row.gross || '—' }}</p>
                                                    </div>
                                                    <div>
                                                        <p class="text-white/40 text-[10px] uppercase tracking-wide">Effective</p>
                                                        <p class="font-medium">{{ row.effective || '—' }}</p>
                                                    </div>
                                                    <div>
                                                        <p class="text-white/40 text-[10px] uppercase tracking-wide">Total Break</p>
                                                        <p class="font-medium" data-testid="history-total-break">{{ row.historyTotalBreak || row.breakTaken || '—' }}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div v-if="!logsLoading && !logRows.length" class="px-4 py-6 text-center text-sm text-white/60">
                            No attendance records for this period.
                        </div>
                    </div>
                </template>

                <div v-else-if="activeTab === 'calendar'">
                    <AttendanceCalendar />
                </div>

                <div v-else-if="activeTab === 'requests'"
                    class="rounded-lg bg-white/10 border border-white/20 backdrop-blur-2xl shadow-[0_18px_60px_rgba(0,0,0,0.85)] overflow-hidden mt-4">
                    <div class="flex items-center justify-between px-4 py-3 border-b border-white/10">
                        <p class="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Attendance Requests</p>
                        <button type="button" @click="loadRequests"
                            class="rounded-lg p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white"
                            aria-label="Refresh requests" data-testid="requests-refresh">
                            <Icon name="lucide:refresh-cw" class="h-4 w-4" />
                        </button>
                    </div>
                    <div v-if="requestsLoading" class="px-4 py-8 space-y-3 animate-pulse" data-testid="requests-loading">
                        <div v-for="i in 4" :key="i" class="h-4 w-full rounded bg-white/10" />
                    </div>
                    <div v-else-if="requestsError" class="px-4 py-3 text-xs text-rose-300">{{ requestsError }}</div>
                    <div v-else-if="!requestsList.length" class="px-4 py-10 text-center text-sm text-white/55">
                        No attendance requests yet.
                    </div>
                    <div v-else class="divide-y divide-white/5" data-testid="requests-list">
                        <div v-for="request in requestsList" :key="request.id" class="px-4 py-3 flex flex-wrap items-center gap-3">
                            <span class="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border"
                                :class="requestStatusClass(request.status)">
                                <Icon :name="requestStatusIcon(request.status)" class="h-4 w-4" />
                            </span>
                            <div class="min-w-0 flex-1">
                                <p class="text-sm text-white/85 font-medium">{{ request.dateLabel }}</p>
                                <p class="text-[11px] text-white/45 truncate">
                                    {{ request.typeLabel }} · {{ request.timeLabel }}
                                </p>
                                <p v-if="request.note" class="text-[11px] text-white/40 truncate">“{{ request.note }}”</p>
                            </div>
                            <span class="text-[10px] font-bold uppercase tracking-wider rounded px-2 py-1 border"
                                :class="requestStatusClass(request.status)">
                                {{ request.status }}
                            </span>
                        </div>
                    </div>
                </div>

                <div v-if="activeTab === 'overtime'" class="rounded-lg bg-white/10 border border-white/20 backdrop-blur-2xl shadow-[0_18px_60px_rgba(0,0,0,0.85)] mt-4 p-8 text-center">
                    <Icon name="lucide:clock-3" class="w-8 h-8 text-white/40 mx-auto mb-2" />
                    <p class="text-sm text-white/60">No overtime requests</p>
                    <p class="text-xs text-white/40 mt-1">Overtime requests will appear here.</p>
                </div>
            </div>

            <!-- Regularisation / Partial day request -->
            <RequestAttendanceRegularization :open="showRegulariseModal"
                :selected-date="regulariseDateLabel" :shift="regulariseShift"
                :remaining-balance="regularisationRemaining" :used="regularisationUsed" :limit="regularisationLimit"
                :period-label="regularisationPeriodLabel" :logs="regulariseLogs"
                :require-note="regularisationReasonRequired" :submitting="regulariseSubmitting"
                :error="regulariseError" :on-close="closeRegulariseModal" :on-submit="submitRegularisation" />
            <PartialDayDrawer v-model="showPartialDayDrawer" :max-minutes="partialDayMaxMinutes" @submitted="onPartialDaySubmitted" />

        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAttendancePeriodFilters } from '../../../data/attendanceLogMock'
import { useEmployeeAttendanceStore as useClockAttendanceStore } from '../../../stores/organization/attendance.store'
import {
    assignmentForDate,
    formatShiftTime,
    isFlexibleShift,
} from '../../../data/attendanceCalendar'
import { loadAttendanceCalendarData } from '../../../data/attendanceCalendarData'
import { useAuthStore } from '../../../stores/shared/auth.store'
import AttendanceTimings from '../../../components/attendance/AttendanceTimings.vue'
import AttendanceActions from '../../../components/attendance/AttendanceActions.vue'
import AttendanceTabs from '../../../components/attendance/AttendanceTabs.vue'
import AttendanceCalendar from '../../../components/attendance/AttendanceCalendar.vue'
import RequestAttendanceRegularization from '../../../components/attendance/RequestAttendanceRegularization.vue'
import PartialDayDrawer from '../../../components/attendance/PartialDayDrawer.vue'

definePageMeta({
    layout: 'auth',
    key: () => 'employee-attendance',
    keepAliveKey: 'employee-attendance',
})

// Mount counter for persistence verification (parent must not remount on tab param change)
if (import.meta.client) {
    window.__attMountCount = (window.__attMountCount || 0) + 1
}

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const clockStore = useClockAttendanceStore()

const VALID_TABS = ['logs', 'calendar', 'requests', 'overtime']
const pathToTab = (path) => {
    const p = (path || '').replace(/\/+$/, '')
    if (p === '/employee/attendance/calendar') return 'calendar'
    if (p === '/employee/attendance/requests') return 'requests'
    if (p === '/employee/attendance/overtime') return 'overtime'
    if (p === '/employee/attendance/logs') return 'logs'
    return 'logs'
}
const tabToPath = {
    logs: '/employee/attendance/logs',
    calendar: '/employee/attendance/calendar',
    requests: '/employee/attendance/requests',
    overtime: '/employee/attendance/overtime',
}

const activeTab = ref(pathToTab(route.path))

const setTab = (tab) => {
    if (!VALID_TABS.includes(tab)) return
    if (activeTab.value === tab) return
    activeTab.value = tab
    router.push(tabToPath[tab])
}

watch(() => route.path, (path) => {
    const tab = pathToTab(path)
    if (VALID_TABS.includes(tab)) activeTab.value = tab
})

/* ---- Attendance Logs (dynamic: backend attendance records + raw punches) ---- */
const now = new Date()
const periodFilters = computed(() => getAttendancePeriodFilters(now))
const selectedPeriod = ref('30d')
const logRows = computed(() => clockStore.logRows)
const logsLoading = computed(() => clockStore.logsLoading)
const logsError = computed(() => clockStore.logsError)

const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

const selectedPeriodLabel = computed(() => {
    if (selectedPeriod.value === '30d') {
        return `Last 30 Days · ${MONTH_FULL[now.getMonth()]} ${now.getFullYear()}`
    }
    const [y, m] = selectedPeriod.value.split('-').map(Number)
    return `${MONTH_FULL[m - 1]} ${y}`
})

watch(selectedPeriod, (periodId) => {
    clockStore.fetchAttendanceLogs({ periodId })
}, { immediate: true })

watch(() => auth.employee || auth.user?.id, (id) => {
    if (id) clockStore.fetchAttendanceLogs({ periodId: selectedPeriod.value })
})

const openMenuId = ref(null)

const toggleRowMenu = (id) => {
    openMenuId.value = openMenuId.value === id ? null : id
}

function firstClockIn(row) {
    return row?.history?.find(e => e.type === 'CLOCK_IN')?.time || row?.actualIn || ''
}
function lastClockOut(row) {
    const outs = (row?.history || []).filter(e => e.type === 'CLOCK_OUT')
    return outs.length ? outs[outs.length - 1].time : (row?.actualOut || '')
}

/* ---- Regularisation / Partial day request ---- */
const showRegulariseModal = ref(false)
const regulariseSubmitting = ref(false)
const regulariseIsPartialDay = ref(false)
const regulariseError = ref('')
const regulariseTarget = ref(null)
const regulariseLogs = ref([])
const showPartialDayDrawer = ref(false)
const partialDayMaxMinutes = computed(() => 540)

/* Regularisation entitlement comes from the resolved TTP + own request count */
const regularisationLimit = ref(0)
const regularisationUsed = ref(0)
const regularisationRemaining = ref(0)
const regularisationPeriodLabel = ref('This month')
const regularisationReasonRequired = ref(false)
const regularisationReasonOptions = ref([])
const remoteFlags = ref({ workFromHome: false, onDuty: false })

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function periodForDate(frequency, dateKey) {
    const base = dateKey ? new Date(`${dateKey}T00:00:00`) : new Date()
    const d = Number.isNaN(base.getTime()) ? new Date() : base
    if (frequency === 'WEEK') {
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
        start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
        const end = new Date(start); end.setDate(start.getDate() + 7)
        return { start, end, label: `Week of ${start.toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}` }
    }
    if (frequency === 'YEAR') {
        return { start: new Date(d.getFullYear(), 0, 1), end: new Date(d.getFullYear() + 1, 0, 1), label: `${d.getFullYear()}` }
    }
    return { start: new Date(d.getFullYear(), d.getMonth(), 1), end: new Date(d.getFullYear(), d.getMonth() + 1, 1), label: `${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}` }
}

async function loadRegularisationBalance(targetDateKey = '') {
    const employeeId = auth.employee || auth.user?.id || ''
    if (!employeeId) return

    const { $api } = useNuxtApp()
    try {
        const { data } = await $api.get('/time-tracking-policies/resolve', {
            params: { employee_id: employeeId },
        })
        let config = data?.policy?.regularisation_json || {}
        if (typeof config === 'string') {
            try { config = JSON.parse(config) } catch { config = {} }
        }

        const frequency = String(config.attendanceRegularisationFrequency || 'MONTH').toUpperCase()
        const hasLimit = config.attendanceRegularisationFrequencyEnabled === true
        const limit = hasLimit ? Math.max(0, Number(config.attendanceRegularisationTimes) || 0) : 0
        regularisationLimit.value = limit
        regularisationReasonRequired.value = config.attendanceRegularisationReasonRequired === true
        regularisationReasonOptions.value = Array.isArray(config.attendanceRegularisationReasons)
            ? config.attendanceRegularisationReasons
            : []

        let remote = data?.policy?.remote_json || {}
        if (typeof remote === 'string') {
            try { remote = JSON.parse(remote) } catch { remote = {} }
        }
        remoteFlags.value = {
            workFromHome: remote.workFromHome === true,
            onDuty: remote.onDuty === true,
        }

        const { start, end, label } = periodForDate(frequency, targetDateKey)
        regularisationPeriodLabel.value = label

        // Prefer backend usage endpoint (month-aware). Fall back to client count by target attendance date.
        let used = 0
        if (frequency === 'MONTH') {
            const month = targetDateKey ? targetDateKey.slice(0, 7) : new Date().toISOString().slice(0, 7)
            try {
                const { data: usage } = await $api.get('/attendance/regularise/usage', { params: { employee_id: employeeId, month } })
                if (usage && typeof (usage.used ?? usage.data?.used) === 'number') {
                    used = Number(usage.used ?? usage.data?.used)
                    if (typeof (usage.max ?? usage.data?.max) === 'number') regularisationLimit.value = hasLimit ? Math.max(0, Number(usage.max ?? usage.data?.max)) : 0
                } else { throw new Error('no usage shape') }
            } catch {
                const { data: listData } = await $api.get('/attendance/regularise', { params: { employee_id: employeeId } })
                used = (listData?.regularisations || []).filter((item) => {
                    const key = dateKeyLike(item.date || item.created_at)
                    if (!key) return false
                    const at = new Date(`${key}T00:00:00`)
                    return !Number.isNaN(at.getTime()) && at >= start && at < end
                }).length
            }
        } else {
            const { data: listData } = await $api.get('/attendance/regularise', { params: { employee_id: employeeId } })
            used = (listData?.regularisations || []).filter((item) => {
                const key = dateKeyLike(item.date || item.created_at)
                if (!key) return false
                const at = new Date(`${key}T00:00:00`)
                return !Number.isNaN(at.getTime()) && at >= start && at < end
            }).length
        }
        regularisationUsed.value = used
        regularisationRemaining.value = hasLimit ? Math.max(0, regularisationLimit.value - used) : 999
    } catch (err) {
        console.error('[Regularisation] balance load failed:', err)
    }
}

/* ---- Submitted attendance requests (own) ---- */
const requestsList = ref([])
const requestsLoading = ref(false)
const requestsError = ref('')

function dateKeyLike(value) {
    const s = String(value || '')
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (m) return `${m[1]}-${m[2]}-${m[3]}`
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
    const d = new Date(s)
    return Number.isNaN(d.getTime())
        ? ''
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function requestDateLabel(value, fallback) {
    const key = dateKeyLike(value) || fallback
    if (!key) return '—'
    const d = new Date(`${key}T00:00:00`)
    return Number.isNaN(d.getTime()) ? key : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function requestTimeLabel(inTime, outTime) {
    const fmt = (value) => {
        if (!value) return '—'
        const d = new Date(value)
        if (Number.isNaN(d.getTime())) return '—'
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase()
    }
    return `${fmt(inTime)} → ${fmt(outTime)}`
}

function requestStatusClass(status) {
    const value = String(status || '').toUpperCase()
    if (value === 'APPROVED') return 'text-emerald-300 border-emerald-400/25 bg-emerald-500/10'
    if (value === 'REJECTED') return 'text-rose-300 border-rose-400/25 bg-rose-500/10'
    return 'text-amber-300 border-amber-400/25 bg-amber-500/10'
}

function requestStatusIcon(status) {
    const value = String(status || '').toUpperCase()
    if (value === 'APPROVED') return 'lucide:check-circle-2'
    if (value === 'REJECTED') return 'lucide:x-circle'
    return 'lucide:clock-3'
}

async function loadRequests() {
    const employeeId = auth.employee || auth.user?.id || ''
    if (!employeeId) return
    requestsLoading.value = true
    requestsError.value = ''
    try {
        const { $api } = useNuxtApp()
        const regRes = await $api.get('/attendance/regularise', { params: { employee_id: employeeId } }).catch(() => ({ data: {} }))
        const regs = (regRes.data?.regularisations || []).map((item) => ({
            ...item,
            kind: 'REGULARISATION',
            dateLabel: requestDateLabel(item.date),
            typeLabel: item.type === 'EXEMPT_PENALTY' ? 'Exempt penalty' : 'Adjust logs',
            timeLabel: item.type === 'EXEMPT_PENALTY' ? 'Penalty exemption' : requestTimeLabel(item.requested_in_time, item.requested_out_time),
        }))
        requestsList.value = regs.sort((a, b) => new Date(b.created_at || b.date) - new Date(a.created_at || a.date))
    } catch (err) {
        requestsError.value = err?.response?.data?.error || err?.message || 'Failed to load requests'
    } finally {
        requestsLoading.value = false
    }
}

watch(activeTab, (tab) => {
    if (tab === 'requests') loadRequests()
})

const regulariseDateLabel = computed(() => {
    const key = regulariseTarget.value?.dateKey
    if (!key) return regulariseTarget.value?.date || ''
    const d = new Date(`${key}T00:00:00`)
    return Number.isNaN(d.getTime())
        ? key
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
})

function to24h(label) {
    const m = String(label || '').match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i)
    if (!m) return null
    let h = Number(m[1]) % 12
    if (/pm/i.test(m[3] || '')) h += 12
    return `${String(h).padStart(2, '0')}:${m[2]}`
}

function toIsoTime(value, dateKey) {
    return value && dateKey ? `${dateKey}T${value}:00` : ''
}

const openRegularise = async (row, options = {}) => {
    const partialDay = typeof options === 'boolean' ? options : !!options.partialDay
    openMenuId.value = null
    regulariseIsPartialDay.value = partialDay
    regulariseError.value = ''
    regulariseTarget.value = {
        date: row.date,
        dateKey: row.dateKey || '',
        attendanceId: row.attendanceId || '',
    }
    await loadRegularisationBalance(row.dateKey || '')

    const sessions = []
    for (const punch of row.history || []) {
        if (punch.type === 'CLOCK_IN') {
            sessions.push({
                id: punch.id || `in-${sessions.length}`,
                source: 'Web Clock In',
                inTime: to24h(punch.time),
                outTime: null,
            })
        } else {
            const open = [...sessions].reverse().find((s) => s.inTime && !s.outTime)
            if (open) open.outTime = to24h(punch.time)
        }
    }
    if (!sessions.length) {
        sessions.push({ id: `session-${row.dateKey}`, source: 'Web Clock In', inTime: null, outTime: null })
    }
    regulariseLogs.value = sessions
    showRegulariseModal.value = true
}

const onQuickAction = (id) => {
    const toast = useToast()
    if (id === 'partial-day') {
        showPartialDayDrawer.value = true
        return
    }
    if (id === 'attendance-policy') {
        const orgId = route.params.organization || useAuthStore().organization || ''
        if (orgId) navigateTo(`/organization/${orgId}/organization/time-tracking`)
        else toast.info({ title: 'Attendance Policy', message: 'Attendance policy is not available in this context.', timeout: 2500 })
        return
    }
    const label = id === 'wfh' ? 'Work From Home' : id === 'on-duty' ? 'On Duty' : 'Action'
    toast.info({
        title: label,
        message: `${label} requests are not available in this portal yet.`,
        timeout: 2500,
    })
}

const closeRegulariseModal = () => {
    showRegulariseModal.value = false
    regulariseError.value = ''
}

const onPartialDaySubmitted = async () => {
  showPartialDayDrawer.value = false
  await loadRequests()
  if (activeTab.value !== 'requests') setTab('requests')
}

const submitRegularisation = async ({ logs, note }) => {
    if (regulariseSubmitting.value) return
    regulariseSubmitting.value = true
    regulariseError.value = ''
    const toast = useToast()
    try {
        const dateKey = regulariseTarget.value?.dateKey || ''
        const isPartialDay = regulariseIsPartialDay.value
        const rows = isPartialDay ? [{}] : logs
        const remaining = Number(regularisationRemaining.value)

        if (rows.length > remaining) {
            throw new Error(`Only ${remaining} request${remaining === 1 ? '' : 's'} remaining for this period.`)
        }

        const { $api } = useNuxtApp()
        const failures = []
        for (const [index, row] of rows.entries()) {
            const suffix = rows.length > 1 ? ` (Log ${index + 1}: ${row.inTime} - ${row.outTime})` : ''
            const baseNote = isPartialDay ? `Partial day request. ${note || ''}` : note
            const payload = {
                attendance_id: regulariseTarget.value?.attendanceId || '',
                date: dateKey,
                type: isPartialDay ? 'EXEMPT_PENALTY' : 'ADJUST_LOGS',
                requested_in_time: isPartialDay ? '' : toIsoTime(row.inTime, dateKey),
                requested_out_time: isPartialDay ? '' : toIsoTime(row.outTime, dateKey),
                note: `${baseNote}${suffix}`.trim(),
            }
            try {
                await $api.post('/attendance/regularise', payload)
            } catch (err) {
                failures.push(err?.response?.data?.error || err?.message || 'Request failed')
            }
        }

        if (failures.length) {
            throw new Error(`${failures.length} of ${rows.length} requests failed: ${failures.join('; ')}`)
        }

        toast.success({
            title: 'Success!',
            message: `${rows.length} request${rows.length === 1 ? '' : 's'} submitted`,
            timeout: 1500,
        })
        await loadRegularisationBalance(regulariseTarget.value?.dateKey || '')
        await loadRequests()
    } finally {
        regulariseSubmitting.value = false
    }
}

/* ---- Timing card: today's employee shift (same loader/resolution as Calendar) ---- */
const timingShift = ref(null)
const timingLoading = ref(true)

const regulariseShift = computed(() => {
    const shift = timingShift.value
    if (!shift || shift.flexible || !shift.startTime || !shift.endTime) {
        return { start: 'Flexible', end: '' }
    }
    return { start: shift.startTime, end: shift.endTime }
})

const timingEmployeeId = computed(() => {
    const e = auth.employee
    if (!e) return ''
    if (typeof e === 'string') return e
    return e.id || e.employee_id || ''
})
const timingOrganizationId = computed(() => auth.organization || auth.user?.organization_id || '')

function hmToMinutes(hm) {
    const m = String(hm || '').match(/^(\d{1,2}):(\d{2})/)
    if (!m) return null
    return Number(m[1]) * 60 + Number(m[2])
}

function durationLabel(startHm, endHm) {
    const a = hmToMinutes(startHm)
    let b = hmToMinutes(endHm)
    if (a === null || b === null) return ''
    if (b < a) b += 24 * 60
    const total = b - a
    const h = Math.floor(total / 60)
    const min = total % 60
    return min ? `${h}h ${min}m` : `${h}h 0m`
}

function buildTimingShift(assignment) {
    const s = assignment?.shift || null
    if (!s) return null
    const flexible = isFlexibleShift(s)
    return {
        name: s.name || 'Assigned shift',
        startTime: flexible ? 'Flexible' : formatShiftTime(s.start_time),
        endTime: flexible ? '' : formatShiftTime(s.end_time),
        duration: flexible ? 'Flexible' : durationLabel(s.start_time, s.end_time),
        breakMinutes: Number(s.break_minutes) || 0,
        flexible,
    }
}

async function loadTodayTimingShift() {
    if (!timingEmployeeId.value) {
        timingShift.value = null
        timingLoading.value = false
        return
    }
    timingLoading.value = true
    try {
        const data = await loadAttendanceCalendarData({
            employeeId: timingEmployeeId.value,
            organizationId: timingOrganizationId.value,
        })
        const assignment = assignmentForDate(new Date(), data.shiftAssignments || [])
        timingShift.value = buildTimingShift(assignment)
    } catch (err) {
        console.error('[AttendanceTimings] load failed:', err)
        timingShift.value = null
    } finally {
        timingLoading.value = false
    }
}

onMounted(() => {
    loadTodayTimingShift()
    loadRegularisationBalance()
})

watch([timingEmployeeId, timingOrganizationId], ([emp], [prevEmp]) => {
    if (emp && emp !== prevEmp) {
        loadTodayTimingShift()
        loadRegularisationBalance()
    }
})

const onDocClick = () => {
    openMenuId.value = null
}

onMounted(() => {
    document.addEventListener('click', onDocClick)
})

onBeforeUnmount(() => {
    document.removeEventListener('click', onDocClick)
})
</script>

<style scoped>
.tab-content {
    animation: fade-in .2s ease;
}

@keyframes fade-in {
    from {
        opacity: 0;
        transform: translateY(4px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
