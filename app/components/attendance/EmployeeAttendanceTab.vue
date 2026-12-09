<template>
    <div data-testid="employee-attendance-content"
        class="flex flex-col gap-2 flex-1 min-h-0">
        <!-- Loading -->
        <div v-if="loading" class="flex items-center justify-center h-full w-full">
            <UiLoader />
        </div>

        <template v-else>
            <!-- Header -->
            <div class="flex flex-col gap-2">
                <p class="text-xs text-white/50">Filter by employee, department, dates, and penalty; review check-in/out counts per day.</p>

                <!-- Filters -->
                <div class="rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl p-3">
                    <div class="text-[11px] uppercase tracking-[0.2em] text-white/55 font-semibold mb-2">Filters</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2">
                        <FormSelect v-model="year" :options="years" color="#fff" placeholder="Year" :clearable="false" />
                        <FormSelect v-model="month" :options="months" color="#fff" placeholder="Month" :clearable="false" />
                        <FormSelect v-model="filterEmployee" :options="employeeOptions" color="#fff" placeholder="All Employees" />
                        <FormSelect v-model="filterDepartment" :options="departmentOptions" color="#fff" placeholder="All Departments" />
                        <FormSelect v-if="hasSubDepartments" v-model="filterSubDepartment" :options="subDepartmentOptions" color="#fff" placeholder="All Sub Departments" />
                        <input v-model="filterStartDate" type="date" class="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-white/30" aria-label="Start Date" />
                        <input v-model="filterEndDate" type="date" class="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-white/30" aria-label="End Date" />
                        <FormSelect v-model="filterPenalty" :options="penaltyOptions" color="#fff" placeholder="Penalty" />
                    </div>
                </div>

            </div>
            <!-- Attendance Table -->
            <div class="rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full text-sm min-w-[1100px]">
                        <thead>
                            <tr class="bg-white/5 border-b border-white/10 text-[11px] uppercase tracking-wider text-white/55">
                                <th class="px-3 py-3 text-left font-medium">Employee</th>
                                <th class="px-3 py-3 text-left font-medium">Department</th>
                                <th v-if="hasSubDepartments" class="px-3 py-3 text-left font-medium">Sub Department</th>
                                <th class="px-3 py-3 text-left font-medium">Date</th>
                                <th class="px-3 py-3 text-left font-medium">Check-In</th>
                                <th class="px-3 py-3 text-left font-medium">Check-Out</th>
                                <th class="px-3 py-3 text-left font-medium">Check-In/Out Count</th>
                                <th class="px-3 py-3 text-left font-medium">Penalty</th>
                                <th class="px-3 py-3 text-left font-medium">Status</th>
                                <th class="px-3 py-3 text-right font-medium">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="att in filteredRows" :key="att.id || (att.employee_id + att._date)" class="border-b border-white/5 hover:bg-white/5 transition-colors">
                                <td class="px-3 py-3">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <div class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold bg-white/10 border border-white/15 shrink-0">{{ employeeInitials(att.employee) }}</div>
                                        <div class="min-w-0">
                                            <div class="text-white/90 font-medium truncate">{{ att.employee?.first_name }} {{ att.employee?.last_name }}</div>
                                            <div class="text-[11px] text-white/45 truncate">{{ att.employee?.email || '—' }}</div>
                                        </div>
                                    </div>
                                </td>
                                <td class="px-3 py-3 text-white/75">{{ att._dept }}</td>
                                <td v-if="hasSubDepartments" class="px-3 py-3 text-white/75">{{ att._subDept }}</td>
                                <td class="px-3 py-3 text-white/80 whitespace-nowrap">{{ formatFullDate(att._date) }}</td>
                                <td class="px-3 py-3 text-white/80 font-mono">{{ formatTime(att.check_in) || '—' }}</td>
                                <td class="px-3 py-3 text-white/80 font-mono">{{ formatTime(att.check_out) || '—' }}</td>
                                <td class="px-3 py-3 text-white/80">{{ checkinCount(att) }} / {{ checkoutCount(att) }}</td>
                                <td class="px-3 py-3">
                                    <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] border" :class="penaltyValue(att) > 0 ? 'bg-red-500/20 text-red-300 border-red-500/30' : 'bg-white/10 text-white/60 border-white/15'" :title="penaltyTitle(att)">{{ penaltyLabel(att) }}</span>
                                </td>
                                <td class="px-3 py-3">
                                    <span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border" :class="statusChipClass(displayStatus(att))" :title="statusTitle(att)">
                                        <span class="h-1.5 w-1.5 rounded-full mr-1.5" :class="statusDotClass(displayStatus(att))"></span>{{ displayStatus(att) }}
                                    </span>
                                </td>
                                <td class="px-3 py-3 text-right">
                                    <button v-if="!canRegularise(att)" disabled class="px-3 py-1.5 text-[11px] font-medium rounded-lg border border-white/10 text-white/40 cursor-not-allowed">{{ actionLabel(att) }}</button>
                                    <button v-else @click="openRegulariseModal(att, att._date)" class="px-3 py-1.5 text-[11px] font-medium rounded-lg border border-white/20 text-white/80 hover:bg-white/10 transition">Regularise</button>
                                </td>
                            </tr>
                            <tr v-if="!filteredRows.length">
                                <td :colspan="hasSubDepartments ? 10 : 9" class="px-3 py-10 text-center text-white/50">No attendance data found for selected filters.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </template>
    </div>

    <!-- Regularise Modal -->
    <Teleport to="body">
        <div v-if="showRegulariseModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            @click.self="showRegulariseModal = false">
            <div class="bg-white/10 backdrop-blur-2xl border border-white/15 rounded-lg w-full max-w-md p-6 shadow-2xl">
                <h3 class="text-lg font-semibold text-white/90 mb-4">Regularise Attendance</h3>
                <div v-if="regStore.usage.remaining === 0" class="mb-4 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 text-sm">
                    {{ regStore.usage.max }} regularization(s) already done for this month. You cannot submit more this month.
                </div>

                <div class="space-y-4">
                    <div class="text-xs text-white/50">
                        {{ regulariseTarget?.employeeName }} — {{ regulariseTarget?.date }}
                    </div>

                    <div>
                        <label class="block text-xs font-medium text-white/60 mb-1">Mode</label>
                        <select v-model="regulariseForm.type"
                            class="w-full bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-white/30">
                            <option v-for="mode in availableRegularisationModes" :key="mode.value" :value="mode.value">
                                {{ mode.label }}
                            </option>
                        </select>
                    </div>

                    <div v-if="regulariseForm.type === 'ADJUST_LOGS'" class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-medium text-white/60 mb-1">In Time</label>
                            <input type="datetime-local" v-model="regulariseForm.requested_in_time"
                                class="w-full bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-white/30" />
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-white/60 mb-1">Out Time</label>
                            <input type="datetime-local" v-model="regulariseForm.requested_out_time"
                                class="w-full bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-white/30" />
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-medium text-white/60 mb-1">Note (required)</label>
                        <textarea v-model="regulariseForm.note" rows="3"
                            class="w-full bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-white/30"
                            placeholder="Reason for regularisation..."></textarea>
                    </div>
                </div>

                <div class="flex justify-end gap-2 mt-6">
                    <button @click="showRegulariseModal = false"
                        class="px-4 py-2 text-xs rounded-lg border border-white/15 text-white/60 hover:bg-white/10 transition">
                        Cancel
                    </button>
                    <button @click="submitRegularise" :disabled="regulariseSubmitting || !regulariseForm.note || regStore.usage.remaining === 0"
                        class="px-4 py-2 text-xs font-medium rounded-lg bg-blue-500/80 text-white hover:bg-blue-500 disabled:opacity-40 transition">
                        {{ regulariseSubmitting ? 'Submitting...' : 'Submit Request' }}
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup>
import { computed, reactive, ref, onMounted, watch } from 'vue'
import { useAttendanceStore } from '~/stores/organization/orgAttendance.store'
import { useAttendanceRegularisationStore } from '~/stores/organization/attendanceRegularisation.store'
import { useAuthStore } from '~/stores/shared/auth.store'
import { useEmployeesStore } from '~/stores/organization/employee.store'

const store = useAttendanceStore()
const regStore = useAttendanceRegularisationStore()
const employeesStore = useEmployeesStore()
const auth = useAuthStore()
const employeeDeptMap = ref({})

const loading = computed(() => store.loading)
const stats = computed(() => store.stats)
const days = computed(() => store.days)
const year = ref({
    value: new Date().getFullYear(),
    label: new Date().getFullYear()
})
const years = computed(() => {
    const baseYear = 2025
    const currentYear = new Date().getFullYear()
    const years = []
    for (let i = currentYear; i >= baseYear; i--) {
        years.push({
            value: i,
            label: i.toString()
        })
    }
    return years
})
const month = ref({
    value: new Date().getMonth() + 1 < 10 ? `0${new Date().getMonth() + 1}` : (new Date().getMonth() + 1).toString(),
    label: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
    ][new Date().getMonth()]
})
const months = computed(() => {
    const selectedYear = Number(year.value?.value ?? year.value)
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonthIndex = now.getMonth() // 0 = Jan

    const allMonths = [
        { value: '01', label: "Jan" },
        { value: '02', label: "Feb" },
        { value: '03', label: "Mar" },
        { value: '04', label: "Apr" },
        { value: '05', label: "May" },
        { value: '06', label: "Jun" },
        { value: '07', label: "Jul" },
        { value: '08', label: "Aug" },
        { value: '09', label: "Sep" },
        { value: '10', label: "Oct" },
        { value: '11', label: "Nov" },
        { value: '12', label: "Dec" },
    ]

    // If selected year is current year -> only months up to current month (inclusive)
    if (selectedYear === currentYear) {
        return allMonths.slice(0, currentMonthIndex + 1)
    }

    // If selected year is less than current year -> all months
    if (selectedYear < currentYear) {
        return allMonths
    }

    // If selected year is in the future -> no months (or return allMonths if you want)
    return []
})

watch(
    [year, month],
    async () => {
        const y = year.value?.value ?? year.value
        const m = month.value?.value ?? month.value
        if (!y || !m) return
        await store.fetchMonthlyAttendance(`${y}-${m}`)
    }
)

async function loadEmployeeDepartments() {
  if (!auth.organization) return
  try {
    employeesStore.organization_id = auth.organization
    employeesStore.page = 1
    employeesStore.limit = 500
    employeesStore.search = ''
    employeesStore.department_id = null
    await employeesStore.fetchEmployees()
    const map = {}
    for (const e of employeesStore.employees || []) {
      const dept = e.department_name || e.departments?.[0]?.department?.name || ''
      const sub = e.sub_department_name || ''
      map[e.id] = { dept, sub }
    }
    employeeDeptMap.value = map
  } catch (e) { console.error('[employee-attendance] loadEmployeeDepartments', e) }
}
onMounted(loadEmployeeDepartments)
watch(() => auth.organization, (v) => { if (v) loadEmployeeDepartments() })

/**
 * Expansion state
 * - expandedDays: per day (date string)
 * - expandedEmployees: per day+employee combination
 */
const expandedDays = reactive({})
const expandedEmployees = reactive({})

const toggleDay = (date) => {
    expandedDays[date] = !expandedDays[date]
}

const employeeKey = (date, employeeId) => `${date}::${employeeId}`

const toggleEmployee = (date, employeeId) => {
    const key = employeeKey(date, employeeId)
    expandedEmployees[key] = !expandedEmployees[key]
}

/** Filters */
const filterEmployee = ref('all')
const filterDepartment = ref('all')
const filterSubDepartment = ref('all')
const filterStartDate = ref('')
const filterEndDate = ref('')
const filterPenalty = ref('all')

const allAttendanceRows = computed(() => (days.value || []).flatMap(d => (d.attendance || []).map(a => ({ ...a, _date: d.date }))))
const employeeOptions = computed(() => {
    const m = new Map()
    allAttendanceRows.value.forEach(a => { const id = a.employee_id; if (id && !m.has(id)) m.set(id, { value: id, label: `${a.employee?.first_name || ''} ${a.employee?.last_name || ''}`.trim() || a.employee?.email || id }) })
    return [{ value: 'all', label: 'All Employees' }, ...[...m.values()].sort((a,b)=>a.label.localeCompare(b.label))]
})
const deptFor = (att) => att.employee?.department_name || att.employee?.department?.name || att.department_name || employeeDeptMap.value[att.employee_id]?.dept || ''
const subDeptFor = (att) => att.employee?.sub_department_name || att.employee?.subDepartment?.name || att.sub_department_name || employeeDeptMap.value[att.employee_id]?.sub || ''
const departmentOptions = computed(() => {
    const s = new Set(allAttendanceRows.value.map(a => deptFor(a)).filter(Boolean))
    return [{ value: 'all', label: 'All Departments' }, ...[...s].sort().map(v => ({ value: v, label: v }))]
})
const subDepartmentOptions = computed(() => {
    const s = new Set(allAttendanceRows.value.map(a => subDeptFor(a)).filter(Boolean))
    return [{ value: 'all', label: 'All Sub Departments' }, ...[...s].sort().map(v => ({ value: v, label: v }))]
})
const hasSubDepartments = computed(() => subDepartmentOptions.value.length > 1)
const penaltyOptions = [
    { value: 'all', label: 'All Penalties' },
    { value: 'with', label: 'With Penalty' },
    { value: 'without', label: 'Without Penalty' },
]

function penaltyValue(att) {
    const penalized = att?.is_penalized ?? att?.isPenalized ?? false
    const days = Number(att?.penalty_days ?? att?.penaltyDays ?? 0) || 0
    return penalized && days > 0 ? days : 0
}
function penaltyLabel(att) {
    const days = penaltyValue(att)
    if (!days) return '—'
    return `${days} day${days === 1 ? '' : 's'}`
}
function penaltyTitle(att) {
    if (!penaltyValue(att)) return ''
    const reason = String(att?.penalty_reason ?? att?.penaltyReason ?? '').replace(/_/g, ' ').toLowerCase()
    const type = String(att?.penalty_type ?? att?.penaltyType ?? '').replace(/_/g, ' ').toLowerCase()
    return [reason, type].filter(Boolean).join(' · ')
}
function regStatus(att) {
    return String(att?.regularisation_status ?? att?.regularisationStatus ?? '').toUpperCase()
}
function displayStatus(att) {
    const rs = regStatus(att)
    if (rs === 'PENDING') return 'PENDING'
    if (rs === 'APPROVED') return 'REGULARISED'
    if (rs === 'REJECTED') return 'REJECTED'
    if (rs === 'CANCELLED') return 'CANCELLED'
    if (String(att?.mode || '').toUpperCase() === 'ON_DUTY') return 'ON DUTY'
    return att?.status || 'PENDING'
}
function statusTitle(att) {
    const minutes = Number(att?.late_arrival_minutes ?? att?.lateArrivalMinutes ?? 0) || 0
    return minutes > 0 ? `Late by ${minutes} min` : ''
}
function canRegularise(att) {
    const rs = regStatus(att)
    if (rs === 'PENDING' || rs === 'APPROVED') return false
    if (att?.status === 'REGULARISED') return false
    if (String(att?.mode || '').toUpperCase() === 'ON_DUTY') return false
    return true
}
function actionLabel(att) {
    const rs = regStatus(att)
    if (rs === 'PENDING') return 'Requested'
    if (rs === 'APPROVED' || att?.status === 'REGULARISED') return 'Regularised'
    return 'Regularise'
}
function checkinCount(att) { return (att?.logs || []).filter(l => l.type === 'CHECK_IN').length }
function checkoutCount(att) { return (att?.logs || []).filter(l => l.type === 'CHECK_OUT').length }

const filteredRows = computed(() => {
    return (days.value || []).flatMap(day => {
        if (filterStartDate.value && day.date < filterStartDate.value) return []
        if (filterEndDate.value && day.date > filterEndDate.value) return []
        return (day.attendance || []).filter(att => {
            if (filterEmployee.value !== 'all' && att.employee_id !== filterEmployee.value) return false
            const dept = deptFor(att)
            const sub = subDeptFor(att)
            if (filterDepartment.value !== 'all' && dept !== filterDepartment.value) return false
            if (filterSubDepartment.value !== 'all' && sub !== filterSubDepartment.value) return false
            const p = penaltyValue(att)
            if (filterPenalty.value === 'with' && p <= 0) return false
            if (filterPenalty.value === 'without' && p > 0) return false
            return true
        }).map(att => ({
            ...att,
            _date: day.date,
            _dept: deptFor(att) || '—',
            _subDept: subDeptFor(att) || '—',
        }))
    }).sort((a,b) => (b._date || '').localeCompare(a._date || ''))
})

/**
 * Regularise modal
 */
const showRegulariseModal = ref(false)
const regulariseSubmitting = ref(false)
const regulariseTarget = ref(null)
const attendancePolicy = ref(null)
const regulariseForm = reactive({
    attendance_id: '',
    date: '',
    type: 'ADJUST_LOGS',
    requested_in_time: '',
    requested_out_time: '',
    note: '',
})

// Compute available regularisation modes from the employee's attendance policy
const availableRegularisationModes = computed(() => {
    const mode = attendancePolicy.value?.regularisation_mode
        || attendancePolicy.value?.regularisationMode
        || 'BOTH'
    if (mode === 'ADJUST_LOGS') return [{ value: 'ADJUST_LOGS', label: 'Adjust time entries' }]
    if (mode === 'EXEMPT_PENALTY') return [{ value: 'EXEMPT_PENALTY', label: 'Exempt from policy penalty' }]
    return [
        { value: 'ADJUST_LOGS', label: 'Adjust time entries' },
        { value: 'EXEMPT_PENALTY', label: 'Exempt from policy penalty' },
    ]
})

const fetchAttendancePolicy = async () => {
    try {
        const { $api } = useNuxtApp()
        const orgId = store.organization_id || useAuthStore().organization
        if (!orgId) return
        const { data } = await $api.get('/attendance-policies', { params: { organization_id: orgId } })
        attendancePolicy.value = data?.policies?.find(p => p.is_active ?? p.isActive) || data?.policies?.[0] || null
    } catch (e) {
        console.error('[attendance] Failed to fetch policy:', e)
    }
}

const openRegulariseModal = async (att, date) => {
    regulariseTarget.value = { employeeName: att.employee_name || att.employee_id, date }
    regulariseForm.attendance_id = att.id || ''
    regulariseForm.date = date
    regulariseForm.type = availableRegularisationModes.value[0]?.value || 'ADJUST_LOGS'
    regulariseForm.requested_in_time = ''
    regulariseForm.requested_out_time = ''
    regulariseForm.note = ''
    await regStore.fetchUsage({ month: date?.slice(0,7) }).catch(()=>{})
    showRegulariseModal.value = true
}

const toast = useToast()
const submitRegularise = async () => {
    if (regStore.usage.remaining === 0) {
        toast?.error?.({ title: `${regStore.usage.max} regularization(s) already done for this month`, timeout: 3000 })
        return
    }
    regulariseSubmitting.value = true
    try {
        const result = await regStore.submitRegularisation({ ...regulariseForm })
        if (result.success) {
            showRegulariseModal.value = false
            toast?.success?.({ title: 'Regularization request submitted', timeout: 2500 })
            const y = year.value?.value ?? year.value
            const m = month.value?.value ?? month.value
            if (y && m) await store.fetchMonthlyAttendance(`${y}-${m}`)
        } else {
            toast?.error?.({ title: result.error || 'Failed to submit regularization', timeout: 3500 })
        }
    } finally {
        regulariseSubmitting.value = false
    }
}

/**
 * Helpers
 */
const formatHours = (h) => {
    if (!h || Number.isNaN(h)) return '0h 0m'
    const hours = Math.floor(h)
    const mins = Math.round((h - hours) * 60)
    return `${hours}h ${mins}m`
}

const formatTime = (dateTimeStr) => {
    if (!dateTimeStr) return ''
    // "25/11/2025, 04:26 pm" → "04:26 pm"
    const parts = dateTimeStr.split(', ')
    return parts[1] || dateTimeStr
}

const formatDayWeek = (isoDate) => {
    if (!isoDate) return { weekday: '', day: '', monthShort: '' }
    const d = new Date(isoDate)
    return {
        weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        day: d.toLocaleDateString('en-IN', { day: '2-digit' }),
        monthShort: d.toLocaleDateString('en-IN', { month: 'short' })
    }
}

const formatFullDate = (isoDate) => {
    if (!isoDate) return ''
    const d = new Date(isoDate)
    return d.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    })
}

const buildPairs = (logs = []) => {
    const pairs = [];
    let i = 0;

    while (i < logs.length) {
        const log = logs[i];

        // CASE: IN followed by OUT → pair them
        if (log.type === "CHECK_IN" && logs[i + 1] && logs[i + 1].type === "CHECK_OUT") {
            pairs.push({ in: log, out: logs[i + 1] });
            i += 2;
        }
        // CASE: IN but next is IN or nothing → left only
        else if (log.type === "CHECK_IN") {
            pairs.push({ in: log, out: null });
            i += 1;
        }
        // CASE: OUT without IN before → right only (rare edge case)
        else if (log.type === "CHECK_OUT") {
            pairs.push({ in: null, out: log });
            i += 1;
        }
    }

    return pairs;
};


const statusChipClass = (status) => {
    switch (status) {
        case 'PRESENT':
            return 'border-emerald-400/60 bg-emerald-500/10 text-emerald-100'
        case 'HALF_DAY':
            return 'border-amber-400/60 bg-amber-500/10 text-amber-100'
        case 'LATE':
            return 'border-orange-400/60 bg-orange-500/10 text-orange-100'
        case 'ABSENT':
            return 'border-rose-400/60 bg-rose-500/10 text-rose-100'
        case 'REGULARISED':
            return 'border-sky-400/60 bg-sky-500/10 text-sky-100'
        case 'PENDING':
            return 'border-amber-400/60 bg-amber-500/10 text-amber-100'
        case 'REJECTED':
            return 'border-rose-400/60 bg-rose-500/10 text-rose-100'
        case 'CANCELLED':
            return 'border-white/30 bg-white/10 text-white/70'
        case 'LEAVE':
            return 'border-violet-400/60 bg-violet-500/10 text-violet-100'
        case 'HOLIDAY':
            return 'border-cyan-400/60 bg-cyan-500/10 text-cyan-100'
        case 'WEEKLY_OFF':
        case 'WEEK_OFF':
            return 'border-fuchsia-400/60 bg-fuchsia-500/10 text-fuchsia-100'
        case 'ON DUTY':
            return 'border-sky-400/60 bg-sky-500/10 text-sky-100'
        default:
            return 'border-white/40 bg-white/10 text-white'
    }
}

const statusDotClass = (status) => {
    switch (status) {
        case 'PRESENT':
            return 'bg-emerald-400'
        case 'HALF_DAY':
            return 'bg-amber-400'
        case 'LATE':
            return 'bg-orange-400'
        case 'ABSENT':
            return 'bg-rose-400'
        case 'REGULARISED':
            return 'bg-sky-400'
        case 'PENDING':
            return 'bg-amber-400'
        case 'REJECTED':
            return 'bg-rose-400'
        case 'CANCELLED':
            return 'bg-white/70'
        case 'LEAVE':
            return 'bg-violet-400'
        case 'HOLIDAY':
            return 'bg-cyan-400'
        case 'WEEKLY_OFF':
        case 'WEEK_OFF':
            return 'bg-fuchsia-400'
        case 'ON DUTY':
            return 'bg-sky-400'
        default:
            return 'bg-white'
    }
}

const dayPresentCount = (day) =>
    day.attendance.filter(a => a.status === 'PRESENT' || a.status === 'HALF_DAY' || a.status === 'LATE' || String(a.mode || '').toUpperCase() === 'ON_DUTY').length

const dayAbsentCount = (day) =>
    day.attendance.filter(a => a.status === 'ABSENT').length

const employeeInitials = (emp) => {
    if (!emp) return '?'
    const f = emp.first_name?.[0] || ''
    const l = emp.last_name?.[0] || ''
    return (f + l || '?').toUpperCase()
}

const attendanceRate = computed(() => {
    if (!stats.value?.attendance_rate && stats.value?.attendance_rate !== 0) return 0
    return Math.round(stats.value.attendance_rate)
})

// table uses filteredRows directly

const bestEmployeeName = computed(() => {
    const id = store.stats?.best_attendance_employee
    if (!id || !Array.isArray(store.days)) return '-'
    const day = store.days.find(d => d.attendance.some(a => a.employee_id === id))
    const emp = day?.attendance.find(a => a.employee_id === id)?.employee
    return emp ? `${emp.first_name} ${emp.last_name}` : '-'
})

onMounted(async () => {
    const y = year.value?.value ?? year.value
    const m = month.value?.value ?? month.value
    await Promise.all([
        y && m ? store.fetchMonthlyAttendance(`${y}-${m}`) : Promise.resolve(),
        fetchAttendancePolicy(),
        regStore.fetchUsage({ month: `${y}-${String(m).padStart(2,'0')}` }).catch(()=>{}),
    ])
});
</script>

<style scoped>
.custom-scroll::-webkit-scrollbar {
    width: 6px;
}

.custom-scroll::-webkit-scrollbar-track {
    background: transparent;
}

.custom-scroll::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 999px;
}
</style>
