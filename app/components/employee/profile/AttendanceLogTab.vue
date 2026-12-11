<template>
    <div class="attendance-page text-white" :style="pageStyle">
        <div class="space-y-4">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
                <AttendanceTimings :shift="timingShift" :loading="timingLoading" class="h-full" />
                <AttendanceActions class="h-full" :remote-flags="remoteFlags" :read-only="false" :disable-clock="true" :check-in-at="todaySummary.checkInAt" :check-out-at="todaySummary.checkOutAt" :effective-hours="todaySummary.effectiveHours" :gross-hours="todaySummary.grossHours" @quick-action="onQuickAction" />
            </div>

            <AttendanceTabs :active="activeTab" @change="setTab" />

            <div class="tab-content">
                <template v-if="activeTab === 'logs'">
                    <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mt-4" data-testid="log-period-bar">
                        <div class="shrink-0">
                            <p class="text-[11px] uppercase tracking-[0.2em] text-white/40 font-semibold mb-0.5">Selected period</p>
                            <p class="text-lg md:text-xl font-semibold text-white" data-testid="selected-period-label">{{ selectedPeriodLabel }}</p>
                        </div>
                        <div class="flex flex-wrap items-center justify-start md:justify-end gap-2.5" data-testid="log-period-filters">
                            <button v-for="p in periodFilters" :key="p.id" type="button" data-testid="log-period" :data-period="p.id" @click="selectedPeriod = p.id"
                                class="px-4 py-2 text-sm font-semibold uppercase tracking-wider rounded-lg border transition"
                                :class="selectedPeriod === p.id ? 'text-[#4aff7a] bg-[#4aff7a]/10 border-[#4aff7a]/60' : 'text-white/55 bg-white/5 border-white/10 hover:text-white/85 hover:bg-white/10'">
                                {{ p.label }}
                            </button>
                        </div>
                    </div>

                    <div class="rounded-lg bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg overflow-hidden mt-2">
                        <div v-if="store.logsError" class="px-4 py-2.5 text-sm text-rose-300 bg-rose-500/10 border-b border-rose-400/20" data-testid="attendance-logs-error">{{ store.logsError }}</div>
                        <div v-if="store.logsLoading" class="px-4 py-8 space-y-3 animate-pulse" data-testid="attendance-logs-loading"><div v-for="i in 5" :key="i" class="h-4 w-full rounded bg-white/10" /></div>
                        <div class="overflow-x-auto" v-show="!store.logsLoading">
                            <table v-if="store.logRows.length" class="w-full text-left border-collapse min-w-[720px]" data-testid="attendance-logs-table">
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
                                    <tr v-for="row in store.logRows" :key="row.id" class="hover:bg-white/5 transition">
                                        <td class="px-4 py-3 whitespace-nowrap">
                                            <span class="text-sm text-white/90">{{ row.date }}</span>
                                            <span v-if="row.isRestrictedHoliday" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-200 border border-rose-400/50">Restricted</span>
                                            <span v-if="row.isHoliday" class="ml-2 inline-flex items-center max-w-[160px] truncate px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-200 border border-emerald-400/40" :title="row.holidayName">{{ row.holidayName }}</span>
                                            <span v-else-if="row.isWeekOff" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-fuchsia-500/10 text-fuchsia-100 border border-fuchsia-400/60">W-OFF</span>
                                            <span v-else-if="row.isLeave" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/20">LEAVE</span>
                                            <span v-if="row.isRegularised" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-200 border border-sky-400/40">Reg</span>
                                            <span v-else-if="row.isRegularisationPending" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/25">Reg Pending</span>
                                            <span v-else-if="row.isOnDuty" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-200 border border-indigo-400/40">On Duty</span>
                                            <span v-else-if="row.isOnDutyPending" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-400/10 text-indigo-300 border border-indigo-400/25">On Duty Pending</span>
                                            <span v-else-if="row.isPenalty" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-200 border border-rose-400/50" :title="row.penaltyReason || 'Penalty'">Penalty</span>
                                        </td>
                                        <td v-if="row.isFullDayOff" colspan="4" class="px-4 py-3 text-sm font-semibold text-white/60 text-center">{{ row.fullDayLabel }}</td>
                                        <template v-else>
                                            <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.effective }}</td>
                                            <td class="px-4 py-3 text-sm text-white/70">{{ row.breakTaken }}</td>
                                            <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.gross }}</td>
                                            <td class="px-4 py-3 text-sm">
                                                <span v-if="row.arrival.kind === 'regularised'" class="inline-flex items-center gap-1 text-sky-300 font-medium"><span class="w-1.5 h-1.5 rounded-full bg-sky-400" />{{ row.arrival.label }}</span>
                                                <span v-else-if="row.arrival.kind === 'reg_pending'" class="text-amber-300/90 font-medium">{{ row.arrival.label }}</span>
                                                <span v-else-if="row.arrival.kind === 'late'" class="inline-flex items-center gap-1 font-medium" :class="row.arrival.completed ? 'text-emerald-400/90' : 'text-amber-400/90'"><Icon v-if="row.arrival.completed" name="lucide:check" class="w-3.5 h-3.5" />{{ row.arrival.label }}</span>
                                                <span v-else-if="row.arrival.kind === 'ontime'" class="inline-flex items-center gap-1 text-emerald-400/90 font-medium"><Icon v-if="row.arrival.completed" name="lucide:check" class="w-3.5 h-3.5" /><span v-else class="w-1.5 h-1.5 rounded-full bg-emerald-400" />{{ row.arrival.label }}</span>
                                                <span v-else-if="row.arrival.kind === 'onduty'" class="inline-flex items-center gap-1 text-indigo-300 font-medium"><span class="w-1.5 h-1.5 rounded-full bg-indigo-400" />{{ row.arrival.label }}</span>
                                                <span v-else-if="row.arrival.kind === 'onduty_pending'" class="inline-flex items-center gap-1 text-indigo-300/80 font-medium"><span class="w-1.5 h-1.5 rounded-full bg-indigo-400/70" />{{ row.arrival.label }}</span>
                                                <span v-else class="text-white/45">{{ row.arrival.label }}</span>
                                            </td>
                                        </template>
                                        <td class="px-4 py-3 text-right relative">
                                            <button type="button" data-testid="row-actions" :data-row="row.id" :aria-label="'Actions for ' + row.date" class="p-1.5 rounded-lg text-white/55 hover:text-white hover:bg-white/10 transition" @click.stop="openMenuId = openMenuId === row.id ? null : row.id">
                                                <Icon name="lucide:more-horizontal" class="w-5 h-5" />
                                            </button>
                                            <div v-if="openMenuId === row.id" class="absolute right-2 top-full z-30 mt-1 w-[320px] rounded-lg border border-white/15 bg-[#14161c] shadow-[0_16px_40px_rgba(0,0,0,0.55)] overflow-hidden text-left" data-testid="row-actions-menu" @click.stop>
                                                <div class="px-4 pt-3 pb-2 border-b border-white/10">
                                                    <p class="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold">{{ row.date }}</p>
                                                </div>
                                                <nav class="py-1.5" aria-label="Attendance row actions" data-testid="row-action-buttons">
                                                    <button type="button" data-testid="action-regularize" class="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.07]" @click="openRegularise(row)">
                                                        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/15 text-emerald-300"><Icon name="lucide:clipboard-list" class="h-4 w-4" /></span>
                                                        <span class="flex-1"><span class="block text-sm font-medium text-white/85 group-hover:text-white">Regularize</span><span class="block text-[11px] text-white/40">Adjust logs for this day</span></span>
                                                        <Icon name="lucide:chevron-right" class="h-4 w-4 text-white/25 group-hover:text-white/60 transition" />
                                                    </button>
                                                    <button type="button" data-testid="action-partial-day" class="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.07]" @click="openPartialDay(row)">
                                                        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/25 bg-amber-500/15 text-amber-300"><Icon name="lucide:calendar-clock" class="h-4 w-4" /></span>
                                                        <span class="flex-1"><span class="block text-sm font-medium text-white/85 group-hover:text-white">Apply Partial Day</span><span class="block text-[11px] text-white/40">Late arrival or leave early</span></span>
                                                        <Icon name="lucide:chevron-right" class="h-4 w-4 text-white/25 group-hover:text-white/60 transition" />
                                                    </button>
                                                </nav>
                                                <div class="px-4 py-2.5 border-y border-white/10 bg-white/[0.03]"><p class="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold">Clock In / Clock Out Time</p></div>
                                                <ul class="px-3 py-3 space-y-2" data-testid="history-timeline">
                                                    <li class="flex items-center justify-between gap-2 text-sm"><span class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-400" /><span class="text-emerald-300/90 font-medium">Clock In</span></span><span class="font-mono text-xs text-white/70">{{ firstClockIn(row) || '—' }}</span></li>
                                                    <li class="flex items-center justify-between gap-2 text-sm"><span class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full shrink-0 bg-rose-400" /><span class="text-rose-300/90 font-medium">Clock Out</span></span><span class="font-mono text-xs text-white/70">{{ lastClockOut(row) || '—' }}</span></li>
                                                </ul>
                                                <div class="border-t border-white/10 px-4 py-3 grid grid-cols-3 gap-3 text-sm">
                                                    <div><p class="text-white/40 text-[10px] uppercase tracking-wide">Total Gross</p><p class="font-medium">{{ row.historyTotalGross || row.gross || '—' }}</p></div>
                                                    <div><p class="text-white/40 text-[10px] uppercase tracking-wide">Effective</p><p class="font-medium">{{ row.effective || '—' }}</p></div>
                                                    <div><p class="text-white/40 text-[10px] uppercase tracking-wide">Total Break</p><p class="font-medium">{{ row.historyTotalBreak || row.breakTaken || '—' }}</p></div>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                            <div v-else class="px-4 py-8 text-center text-sm text-white/50" data-testid="attendance-logs-empty">No attendance logs for this period.</div>
                        </div>
                    </div>
                </template>

                <div v-else-if="activeTab === 'calendar'">
                    <AttendanceCalendar :employee-id="employeeId" :organization-id="route.params.organization || ''" />
                </div>

                <template v-else-if="activeTab === 'requests'">
                    <div class="space-y-6 mt-4">
                        <div v-if="requestsError" class="requests-error">{{ requestsError }}</div>
                        <RequestSection title="Work From Home / On Duty Requests" :date-range="rangeLabel(requestRanges.wfh)" :range-start="requestRanges.wfh.start" :range-end="requestRanges.wfh.end" :columns="requestColumns.wfh" :rows="requestRows.wfh" :loading="requestLoading.wfh" :use24-hour="true" empty-text="No Work From Home / On Duty Requests Available." @range-change="onRangeChange('wfh', $event)" @open-log="openRequestLog" />
                        <RequestSection title="Regularization Requests" :date-range="rangeLabel(requestRanges.regularization)" :range-start="requestRanges.regularization.start" :range-end="requestRanges.regularization.end" :columns="requestColumns.regularization" :rows="requestRows.regularization" :loading="requestLoading.regularization" :use24-hour="true" empty-text="No Regularization Requests Available." @range-change="onRangeChange('regularization', $event)" @open-log="openRequestLog" />
                        <RequestSection title="Partial Day Requests" :date-range="rangeLabel(requestRanges.partial)" :range-start="requestRanges.partial.start" :range-end="requestRanges.partial.end" :columns="requestColumns.partial" :rows="requestRows.partial" :loading="requestLoading.partial" :use24-hour="true" empty-text="No Partial Day Requests Available." @range-change="onRangeChange('partial', $event)" @open-log="openRequestLog" />
                        <RequestSection title="Shift Change Requests" :date-range="rangeLabel(requestRanges.shift)" :range-start="requestRanges.shift.start" :range-end="requestRanges.shift.end" :columns="requestColumns.shift" :rows="requestRows.shift" :loading="requestLoading.shift" :use24-hour="true" empty-text="No Shift Change Requests Available." @range-change="onRangeChange('shift', $event)" @open-log="openRequestLog" />
                        <RequestSection title="Weekly Off Requests" :date-range="rangeLabel(requestRanges.weekoff)" :range-start="requestRanges.weekoff.start" :range-end="requestRanges.weekoff.end" :columns="requestColumns.weekoff" :rows="requestRows.weekoff" :loading="requestLoading.weekoff" :use24-hour="true" empty-text="No Weekly Off Requests Available." @range-change="onRangeChange('weekoff', $event)" @open-log="openRequestLog" />
                    </div>
                </template>

                <template v-else-if="activeTab === 'overtime'">
                    <div class="ot-section mt-4">
                        <div class="ot-section-head">
                            <div class="ot-title-wrap">
                                <h2 class="ot-section-title">Overtime Requests</h2>
                                <span class="ot-info" tabindex="0" role="img" aria-label="Raise a request for working extra hours. Overtime is compensated only after approval.">
                                    <Icon name="lucide:info" class="ot-info-icon" />
                                    <span class="ot-tooltip">Raise a request for working extra hours. Overtime is compensated only after approval.</span>
                                </span>
                            </div>
                            <button type="button" class="ot-request-btn" disabled title="Admin view (read-only)">Request Overtime</button>
                        </div>
                        <div class="ot-card">
                            <div v-if="overtimeLoading" class="ot-loading" aria-hidden="true">
                                <div v-for="i in 3" :key="i" class="ot-skeleton" />
                            </div>
                            <div v-else-if="!overtimeRows.length" class="ot-empty">No Overtime Requests Available.</div>
                            <DataTable v-else :columns="overtimeColumns" :rows="overtimeRows" :use24-hour="true" />
                        </div>
                        <p v-if="overtimeError" class="ot-page-error">{{ overtimeError }}</p>
                    </div>
                </template>
            </div>
        </div>
        <PartialDayDrawer v-model="showPartialDayDrawer" :initial-date="partialDayDate" :max-minutes="540" @submitted="onSelfRequestSubmitted" />
        <OnDutyDrawer v-model="showOnDutyDrawer" :employee-id="employeeId" @submitted="onSelfRequestSubmitted" />
        <EmployeeAttendancePolicyModal v-model="showPolicyModal" :employee-id="employeeId" />
    </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useEmployeeAttendanceStore } from '@/stores/organization/attendance.store'
import { getAttendancePeriodFilters } from '@/data/attendanceLogMock'
import { loadAttendanceCalendarData } from '@/data/attendanceCalendarData'
import { assignmentForDate } from '@/data/attendanceCalendar'
import AttendanceTimings from '@/components/attendance/AttendanceTimings.vue'
import AttendanceActions from '@/components/attendance/AttendanceActions.vue'
import AttendanceTabs from '@/components/attendance/AttendanceTabs.vue'
import AttendanceCalendar from '@/components/attendance/AttendanceCalendar.vue'
import RequestSection from '@/components/attendance/RequestSection.vue'
import DataTable from '@/components/attendance/DataTable.vue'
import EmployeeAttendancePolicyModal from '@/components/attendance/EmployeeAttendancePolicyModal.vue'
import PartialDayDrawer from '@/components/attendance/PartialDayDrawer.vue'
import OnDutyDrawer from '@/components/attendance/OnDutyDrawer.vue'

const props = defineProps({ employeeId: { type: String, required: true }, readOnly: { type: Boolean, default: true } })
const store = useEmployeeAttendanceStore()
const route = useRoute()
const now = new Date()
const periodFilters = computed(() => getAttendancePeriodFilters(now))
const selectedPeriod = ref('30d')
const selectedPeriodLabel = computed(() => {
    const p = periodFilters.value.find(x => x.id === selectedPeriod.value)
    return p ? p.label : 'Current Period'
})
const activeTab = ref('logs')
const setTab = (tab) => { activeTab.value = tab }

const timingShift = ref(null)
const timingLoading = ref(false)
const remoteFlags = ref({})
const pageStyle = { '--primary': '#4aff7a' }
const todaySummary = ref({ checkInAt:'', checkOutAt:'', effectiveHours:0, grossHours:0 })
const showPolicyModal = ref(false)
const showPartialDayDrawer = ref(false)
const partialDayDate = ref('')
const showOnDutyDrawer = ref(false)

async function loadTodaySummary() {
  if (!props.employeeId) return
  try {
    const { $api } = useNuxtApp()
    const month = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
    const { data } = await $api.get('/attendance', { params: { employee_id: props.employeeId, month } })
    const day = now.getDate()
    const rec = (data?.attendance || []).find(r => { const d=new Date(r.date); return d.getDate()===day && (d.getMonth()+1)=== (now.getMonth()+1) && d.getFullYear()===now.getFullYear() })
    if (!rec) { todaySummary.value = { checkInAt:'', checkOutAt:'', effectiveHours:0, grossHours:0 }; return }
    const grossMs = rec.grossWorkingHours ? Number(rec.grossWorkingHours) * 3600000 : ((rec.checkIn && rec.checkOut) ? (new Date(rec.checkOut)-new Date(rec.checkIn)) : 0)
    const netMs = rec.totalWorkingHours ? Number(rec.totalWorkingHours) * 3600000 : Math.max(0, grossMs - (Number(rec.totalBreakMinutes||0)*60000))
    todaySummary.value = {
      checkInAt: rec.checkIn ? new Date(rec.checkIn).toISOString() : '',
      checkOutAt: rec.checkOut ? new Date(rec.checkOut).toISOString() : '',
      effectiveHours: Math.max(0, netMs/3600000),
      grossHours: Math.max(0, grossMs/3600000),
    }
  } catch { todaySummary.value = { checkInAt:'', checkOutAt:'', effectiveHours:0, grossHours:0 } }
}
watch(() => props.employeeId, () => { loadTodaySummary() }, { immediate: true })

function toMin(t){ if(!t) return null; const m=String(t).match(/^(\d{1,2}):(\d{2})/); if(!m) return null; return Number(m[1])*60+Number(m[2]) }
function durLabel(a,b){ const s=toMin(a); let e=toMin(b); if(s==null||e==null) return ''; if(e<s) e+=1440; const t=e-s; const h=Math.floor(t/60), mm=t%60; return mm?`${h}h ${mm}m`:`${h}h 0m` }
function fmtShiftTime(v){ if(!v) return ''; if(/[AP]M/i.test(v)) return v; const m=String(v).match(/^(\d{1,2}):(\d{2})/); if(!m) return v; let h=Number(m[1]); const ap=h>=12?'PM':'AM'; h=h%12||12; return `${String(h).padStart(2,'0')}:${m[2]} ${ap}` }
const loadTimings = async () => {
    if (!props.employeeId) return
    timingLoading.value = true
    try {
        const calendar = await loadAttendanceCalendarData({ employeeId: props.employeeId, organizationId: route.params.organization || '' })
        const today = new Date()
        const assignment = assignmentForDate(today, calendar?.shiftAssignments || []) || calendar?.shiftAssignment || null
        const sh = assignment?.shift || calendar?.shift || null
        if (!sh) { timingShift.value = null; return }
        const flexible = !!(sh.isFlexible || sh.is_flexible)
        const startRaw = sh.start_time || sh.startTime || ''
        const endRaw = sh.end_time || sh.endTime || ''
        timingShift.value = {
            name: sh.name || 'Assigned shift',
            flexible,
            startTime: flexible ? 'Flexible' : fmtShiftTime(startRaw),
            endTime: flexible ? '' : fmtShiftTime(endRaw),
            duration: flexible ? 'Flexible' : durLabel(startRaw, endRaw),
            breakMinutes: Number(sh.break_minutes ?? sh.breakMinutes ?? 0) || 0,
        }
    } catch (e) { timingShift.value = null } finally { timingLoading.value = false }
}

const loadLogs = () => {
    if (!props.employeeId) return
    store.fetchAttendanceLogs({ periodId: selectedPeriod.value, employeeId: props.employeeId })
}
watch(() => [props.employeeId, selectedPeriod.value], () => { loadLogs() }, { immediate: true })
watch(() => props.employeeId, () => { loadTimings() }, { immediate: true })
function onQuickAction(action) {
  if (action === 'request-overtime') { setTab('overtime') }
  if (action === 'partial-day') { partialDayDate.value = ''; showPartialDayDrawer.value = true }
  if (action === 'on-duty') { showOnDutyDrawer.value = true }
  if (action === 'attendance-policy') { showPolicyModal.value = true }
}
function onClockAction(){ loadTodaySummary(); loadLogs(); }
function openRegularise(row){ openMenuId.value = null; alert('Regularization is available from the employee self-service portal.') }
function openPartialDay(row){ openMenuId.value = null; partialDayDate.value = row?.dateKey || ''; showPartialDayDrawer.value = true }
async function onSelfRequestSubmitted(){ await fetchAllRequests(); if (activeTab.value !== 'requests') setTab('requests') }

const openMenuId = ref(null)
function firstClockIn(row) { return row?.history?.find(e => e.type === 'CLOCK_IN')?.time || row?.actualIn || '' }
function lastClockOut(row) { const outs = (row?.history || []).filter(e => e.type === 'CLOCK_OUT'); return outs.length ? outs[outs.length - 1].time : (row?.actualOut || '') }
const onDocClick = () => { openMenuId.value = null }
onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))

const REQUEST_TYPES = ['wfh','regularization','partial','shift','weekoff']
const pad2 = (n) => String(n).padStart(2,'0')
const toKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`
const defaultRange = () => { const base=new Date(); const start=new Date(base.getFullYear(),base.getMonth(),base.getDate()-30); const end=new Date(base.getFullYear(),base.getMonth(),base.getDate()+14); return { start: toKey(start), end: toKey(end) } }
const requestRanges = ref({ wfh: defaultRange(), regularization: defaultRange(), partial: defaultRange(), shift: defaultRange(), weekoff: defaultRange() })
const requestRows = ref({ wfh: [], regularization: [], partial: [], shift: [], weekoff: [] })
const requestLoading = ref({ wfh:false, regularization:false, partial:false, shift:false, weekoff:false })
const requestsError = ref('')
function rangeLabel(r){ if(!r?.start||!r?.end) return ''; const f=(s)=>{const d=new Date(s+'T00:00:00'); return d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}; return `${f(r.start)} - ${f(r.end)}` }
const requestColumns = {
    wfh: [
        { key: 'date', label: 'DATE', type: 'date', minWidth: '120px' },
        { key: 'requestType', label: 'TYPE', minWidth: '80px' },
        { key: 'note', label: 'NOTE', type: 'muted', minWidth: '200px' },
        { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
        { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '170px' },
        { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
        { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
    ],
    regularization: [
        { key: 'date', label: 'DATE', type: 'date-sync', minWidth: '150px' },
        { key: 'requestedIn', label: 'REQUESTED IN', type: 'time', minWidth: '130px' },
        { key: 'requestedOut', label: 'REQUESTED OUT', type: 'time', minWidth: '140px' },
        { key: 'note', label: 'NOTE', type: 'muted', minWidth: '200px' },
        { key: 'reason', label: 'REASON', type: 'muted', minWidth: '170px' },
        { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
        { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '170px' },
        { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
        { key: 'log', label: 'LOG', type: 'log', minWidth: '190px' },
        { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
    ],
    partial: [
        { key: 'date', label: 'DATE', type: 'date', minWidth: '120px' },
        { key: 'range', label: 'FROM - TO', type: 'time-range', minWidth: '190px' },
        { key: 'note', label: 'NOTE', type: 'muted', minWidth: '200px' },
        { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
        { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '170px' },
        { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
        { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
    ],
    shift: [
        { key: 'dates', label: 'DATE(S)', type: 'date-range', minWidth: '150px' },
        { key: 'currentShift', label: 'CURRENT SHIFT', minWidth: '150px' },
        { key: 'requestedShift', label: 'REQUESTED SHIFT', minWidth: '160px' },
        { key: 'note', label: 'NOTE', type: 'muted', minWidth: '200px' },
        { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
        { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '170px' },
        { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
        { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
    ],
    weekoff: [
        { key: 'offDates', label: 'OFF DATE(S)', type: 'date-range', minWidth: '160px' },
        { key: 'swapDates', label: 'SWAP WORKING DATE(S)', type: 'date-range', minWidth: '190px' },
        { key: 'note', label: 'NOTE', type: 'muted', minWidth: '200px' },
        { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
        { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '170px' },
        { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
        { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
    ],
}
function normalizeRequestRow(type, item){
  if(type==='partial'){
    return { ...item, range: { from: item.from || item.startTime || '', to: item.to || item.endTime || '' } }
  }
  return item
}
async function fetchRequests(type){
  if(!props.employeeId) { requestRows.value[type]=[]; return }
  requestLoading.value[type]=true; requestsError.value=''
  try{ const { $api } = useNuxtApp(); const range=requestRanges.value[type]; const { data } = await $api.get('/attendance/requests', { params:{ type, from: range.start, to: range.end, employee_id: props.employeeId } }); const items = Array.isArray(data?.items)?data.items:[]; requestRows.value[type]=items.map(i=>normalizeRequestRow(type,i)) }
  catch(err){ requestRows.value[type]=[]; requestsError.value = err?.response?.data?.error || err?.message || 'Failed to load attendance requests' }
  finally{ requestLoading.value[type]=false }
}
function fetchAllRequests(){ return Promise.all(REQUEST_TYPES.map(t=>fetchRequests(t))) }
function onRangeChange(type, range){ requestRanges.value[type] = { start: range?.start||'', end: range?.end||'' }; fetchRequests(type) }
function openRequestLog(row){
  const d = new Date(row?.date)
  if (!Number.isNaN(d.getTime())) {
    const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0')
    const period = `${y}-${m}`
    const exists = (periodFilters.value||[]).some(p=>p.id===period)
    if (exists) selectedPeriod.value = period
  }
  setTab('logs')
}
watch(activeTab,(tab)=>{ if(tab==='requests') fetchAllRequests(); if(tab==='overtime') fetchOvertime() })
watch(() => props.employeeId, () => { if(activeTab.value==='requests') fetchAllRequests(); if(activeTab.value==='overtime') fetchOvertime() })
watch(() => props.employeeId, () => { if (activeTab.value==='requests') fetchAllRequests(); if (activeTab.value==='overtime') fetchOvertime() })

const overtimeRows = ref([]); const overtimeLoading = ref(false); const overtimeError = ref('')
const overtimeColumns=[
    { key: 'dates', label: 'DATE(S)', type: 'date-range', minWidth: '160px' },
    { key: 'hoursPerDay', label: 'OVERTIME HOURS', minWidth: '150px' },
    { key: 'note', label: 'NOTE', type: 'muted', minWidth: '220px' },
    { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
    { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '180px' },
    { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
    { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
]
function formatOvertimeDay(v){ if(!v) return ''; const d=new Date(v); return Number.isNaN(d.getTime())?'':d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) }
function mapOvertimeRow(item){ const from=formatOvertimeDay(item.fromDate||item.fromDateValue); const to=formatOvertimeDay(item.toDate||item.toDateValue); return { id:item.id, kind:'OVERTIME', dates: from&&to&&from!==to?`${from} - ${to}`:(from||to||'—'), hoursPerDay:item.hoursPerDay||'—', note:item.note||'', status:item.status, lastActionBy:item.lastActionBy||null, nextApprover:item.nextApprover||'' } }
async function fetchOvertime(){ if(!props.employeeId){ overtimeRows.value=[]; return } overtimeLoading.value=true; overtimeError.value=''; try{ const { $api } = useNuxtApp(); const { data } = await $api.get('/attendance/overtime-requests', { params:{ employee_id: props.employeeId } }); overtimeRows.value=(Array.isArray(data?.items)?data.items:[]).map(mapOvertimeRow) } catch(err){ overtimeRows.value=[]; overtimeError.value = err?.response?.data?.error || err?.message || 'Failed to load overtime requests' } finally { overtimeLoading.value=false } }
</script>

<style scoped>
.requests-error{margin-bottom:12px;padding:10px 14px;border:1px solid rgba(240,123,123,.35);border-radius:4px;background:rgba(240,123,123,.1);color:#f07b7b;font-size:13px}
.ot-section{--surface:rgba(255,255,255,0.06);--border:rgba(255,255,255,0.15);--text:#e3e8eb;--text-muted:rgba(255,255,255,0.60);--primary-text:#4aff7a;--btn-primary:#4aff7a;--info-icon:rgba(255,255,255,0.60)}
.ot-section-head{display:flex;align-items:center;justify-content:space-between;gap:16px}
.ot-title-wrap{display:flex;align-items:center;gap:8px;min-width:0}
.ot-section-title{margin:0;font-size:26px;font-weight:400;color:var(--text,#e3e8eb);line-height:1.2}
.ot-info{position:relative;display:inline-flex;align-items:center;color:var(--info-icon,#94b0bd);cursor:help;outline:none}
.ot-info-icon{width:16px;height:16px}
.ot-tooltip{position:absolute;bottom:calc(100% + 8px);left:0;z-index:20;width:260px;padding:8px 10px;border:1px solid var(--border,#1d3650);border-radius:8px;background:var(--surface,#0f1d2b);color:var(--text,#e3e8eb);font-size:12px;line-height:1.4;box-shadow:0 8px 24px rgba(0,0,0,.45);opacity:0;visibility:hidden;transition:opacity .12s ease}
.ot-info:hover .ot-tooltip,.ot-info:focus .ot-tooltip{opacity:1;visibility:visible}
.ot-card{margin-top:36px;padding:16px;border:1px solid var(--border,#1d3650);border-radius:8px;background:var(--surface,rgba(255,255,255,0.06));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.ot-empty{display:flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--primary-text,#4aff7a);border-radius:8px;color:var(--primary-text,#4aff7a);font-size:14px}
.ot-loading{display:flex;flex-direction:column;gap:10px}
.ot-skeleton{height:56px;border-radius:4px;background:linear-gradient(90deg,rgba(255,255,255,.04),rgba(255,255,255,.08),rgba(255,255,255,.04));background-size:200% 100%;animation:ot-shimmer 1.2s ease-in-out infinite}
@keyframes ot-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.ot-page-error{margin-top:12px;color:#e5604d;font-size:13px}
.ot-request-btn{flex-shrink:0;padding:10px 16px;border:0;border-radius:8px;background:var(--btn-primary,#4aff7a);color:#0d151c;font-size:14px;font-weight:600;cursor:pointer;transition:filter .15s ease}
.ot-request-btn:hover{filter:brightness(1.05)}
.ot-request-btn:disabled{opacity:.55;cursor:not-allowed;filter:none}
</style>