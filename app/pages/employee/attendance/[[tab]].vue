<template>
    <div class="attendance-page text-white" :style="pageStyle">
        <div class="max-w-full mx-auto px-6 py-5 space-y-6">

            <!-- Header -->
            <div class="flex items-center justify-between gap-4 rounded-lg px-5 py-4 bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg">
                <div>
                    <h1 class="text-lg font-semibold uppercase text-white/90">Logs &amp; Requests</h1>
                    <p class="text-xs text-white/55">Review your daily attendance, requests and overtime.</p>
                </div>
                <label class="hour-format">
                    <button type="button" role="switch" :aria-checked="use24Hour" class="hour-toggle"
                        :class="{ on: use24Hour }" @click="toggle24Hour">
                        <span class="hour-knob" />
                    </button>
                    <span>24 hour format</span>
                </label>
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
                    <div ref="periodBarRef" class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mt-4"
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
                                :data-period="p.id" @click="selectPeriod(p.id)"
                                class="px-4 py-2 text-sm font-semibold uppercase tracking-wider rounded-lg border transition"
                                :class="selectedPeriod === p.id
                                    ? 'text-[#4aff7a] bg-[#4aff7a]/10 border-[#4aff7a]/60'
                                    : 'text-white/55 bg-white/5 border-white/10 hover:text-white/85 hover:bg-white/10'">
                                {{ p.label }}
                            </button>
                            <div v-if="selectedPeriod === 'custom'" class="flex items-center gap-2">
                                <input v-model="customStart" type="date" class="h-[38px] rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white [color-scheme:dark] outline-none transition focus:border-emerald-300/60" aria-label="Custom start date" />
                                <span class="text-white/40 text-xs">to</span>
                                <input v-model="customEnd" type="date" class="h-[38px] rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white [color-scheme:dark] outline-none transition focus:border-emerald-300/60" aria-label="Custom end date" />
                                <button type="button" class="px-3 py-2 text-sm font-semibold rounded-lg border border-emerald-400/40 text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 transition disabled:opacity-40" :disabled="!customStart || !customEnd" @click="applyCustomRange">Apply</button>
                            </div>
                        </div>
                    </div>

                    <!-- Attendance List (dynamic: attendance records + raw punches) -->
                    <div class="rounded-lg bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg overflow-hidden mt-2">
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
                                            <span v-if="row.isRestrictedHoliday"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-200 border border-rose-400/50">
                                                Restricted
                                            </span>
                                            <span v-if="row.isHoliday"
                                                class="ml-2 inline-flex items-center max-w-[160px] truncate px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-200 border border-emerald-400/40"
                                                :title="row.holidayName">
                                                {{ row.holidayName }}
                                            </span>
                                            <span v-else-if="row.isWeekOff"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-fuchsia-500/10 text-fuchsia-100 border border-fuchsia-400/60">
                                                W-OFF
                                            </span>
                                            <span v-else-if="row.isLeave"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/20">
                                                LEAVE
                                            </span>
                                            <span v-if="row.isRegularised"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-200 border border-sky-400/40">
                                                Reg
                                            </span>
                                            <span v-else-if="row.isRegularisationPending"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/25">
                                                Reg Pending
                                            </span>
                                            <span v-else-if="row.isOnDuty"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-200 border border-indigo-400/40">
                                                On Duty
                                            </span>
                                            <span v-else-if="row.isOnDutyPending"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-400/10 text-indigo-300 border border-indigo-400/25">
                                                On Duty Pending
                                            </span>
                                            <span v-else-if="row.isPenalty"
                                                class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-200 border border-rose-400/50"
                                                :title="row.penaltyReason || 'Penalty'">
                                                Penalty
                                            </span>
                                        </td>
                                        <td v-if="row.isFullDayOff" colspan="4"
                                            class="px-4 py-3 text-sm font-semibold text-white/60 text-center">
                                            {{ row.fullDayLabel }}
                                        </td>
                                        <template v-else>
                                            <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.effective }}</td>
                                            <td class="px-4 py-3 text-sm text-white/70">{{ row.breakTaken }}</td>
                                            <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.gross }}</td>
                                            <td class="px-4 py-3 text-sm">
                                                <span v-if="row.arrival.kind === 'regularised'"
                                                    class="inline-flex items-center gap-1 text-sky-300 font-medium">
                                                    <span class="w-1.5 h-1.5 rounded-full bg-sky-400" />
                                                    {{ row.arrival.label }}
                                                </span>
                                                <span v-else-if="row.arrival.kind === 'reg_pending'"
                                                    class="text-amber-300/90 font-medium">{{ row.arrival.label }}</span>
                                                <span v-else-if="row.arrival.kind === 'late'"
                                                    class="inline-flex items-center gap-1 font-medium"
                                                    :class="row.arrival.completed ? 'text-emerald-400/90' : 'text-amber-400/90'">
                                                    <Icon v-if="row.arrival.completed" name="lucide:check"
                                                        class="w-3.5 h-3.5" />
                                                    {{ row.arrival.label }}
                                                </span>
                                                <span v-else-if="row.arrival.kind === 'ontime'"
                                                    class="inline-flex items-center gap-1 text-emerald-400/90 font-medium">
                                                    <Icon v-if="row.arrival.completed" name="lucide:check"
                                                        class="w-3.5 h-3.5" />
                                                    <span v-else class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                    {{ row.arrival.label }}
                                                </span>
                                                <span v-else-if="row.arrival.kind === 'onduty'"
                                                    class="inline-flex items-center gap-1 text-indigo-300 font-medium">
                                                    <span class="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                                                    {{ row.arrival.label }}
                                                </span>
                                                <span v-else-if="row.arrival.kind === 'onduty_pending'"
                                                    class="inline-flex items-center gap-1 text-indigo-300/80 font-medium">
                                                    <span class="w-1.5 h-1.5 rounded-full bg-indigo-400/70" />
                                                    {{ row.arrival.label }}
                                                </span>
                                                <span v-else class="text-white/45">{{ row.arrival.label }}</span>
                                            </td>
                                        </template>
                                        <td class="px-4 py-3 text-right relative">
                                            <button type="button" data-testid="row-actions" :data-row="row.id"
                                                :aria-label="'Actions for ' + row.date"
                                                class="p-1.5 rounded-lg text-white/55 hover:text-white hover:bg-white/10 transition"
                                                @click.stop="toggleRowMenu(row.id)">
                                                <Icon name="lucide:more-horizontal" class="w-5 h-5" />
                                            </button>
                                            <div v-if="openMenuId === row.id"
                                                class="absolute right-2 top-full z-30 mt-1 w-[320px] rounded-lg border border-white/15 bg-[#14161c] shadow-[0_16px_40px_rgba(0,0,0,0.55)] overflow-hidden text-left"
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
                                                            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">
                                                            <Icon name="lucide:clipboard-list" class="h-4 w-4" />
                                                        </span>
                                                        <span class="flex-1">
                                                            <span class="block text-sm font-medium text-white/85 group-hover:text-white">Regularize</span>
                                                            <span class="block text-[11px] text-white/40">Adjust logs for this day</span>
                                                        </span>
                                                        <Icon name="lucide:chevron-right"
                                                            class="h-4 w-4 text-white/25 group-hover:text-white/60 transition" />
                                                    </button>
                                                    <button type="button" data-testid="action-partial-day"
                                                        class="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.07] focus:outline-none focus-visible:bg-white/10"
                                                        @click="openPartialDay(row)">
                                                        <span
                                                            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/25 bg-amber-500/15 text-amber-300">
                                                            <Icon name="lucide:calendar-clock" class="h-4 w-4" />
                                                        </span>
                                                        <span class="flex-1">
                                                            <span class="block text-sm font-medium text-white/85 group-hover:text-white">Apply Partial Day</span>
                                                            <span class="block text-[11px] text-white/40">Late arrival or leave early</span>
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

                <template v-else-if="activeTab === 'requests'">
                    <div class="space-y-6">
                        <div v-if="requestsError" class="requests-error">{{ requestsError }}</div>

                        <RequestSection title="Work From Home / On Duty Requests"
                            :date-range="rangeLabel(requestRanges.wfh)" :range-start="requestRanges.wfh.start"
                            :range-end="requestRanges.wfh.end" :columns="requestColumns.wfh" :rows="requestRows.wfh"
                            :loading="requestLoading.wfh" :use24-hour="use24Hour"
                            empty-text="No Work From Home / On Duty Requests Available."
                            @range-change="onRangeChange('wfh', $event)" @withdraw="cancelRequest"
                            @open-log="openRequestLog" />

                        <RequestSection title="Regularization Requests"
                            :date-range="rangeLabel(requestRanges.regularization)"
                            :range-start="requestRanges.regularization.start"
                            :range-end="requestRanges.regularization.end" :columns="requestColumns.regularization"
                            :rows="requestRows.regularization" :loading="requestLoading.regularization"
                            :use24-hour="use24Hour" empty-text="No Regularization Requests Available."
                            @range-change="onRangeChange('regularization', $event)" @withdraw="cancelRequest"
                            @open-log="openRequestLog" />

                        <RequestSection title="Partial Day Requests"
                            :date-range="rangeLabel(requestRanges.partial)" :range-start="requestRanges.partial.start"
                            :range-end="requestRanges.partial.end" :columns="requestColumns.partial"
                            :rows="requestRows.partial" :loading="requestLoading.partial" :use24-hour="use24Hour"
                            empty-text="No Partial Day Requests Available."
                            @range-change="onRangeChange('partial', $event)" @withdraw="cancelRequest"
                            @open-log="openRequestLog" />

                        <RequestSection title="Shift Change Requests"
                            :date-range="rangeLabel(requestRanges.shift)" :range-start="requestRanges.shift.start"
                            :range-end="requestRanges.shift.end" :columns="requestColumns.shift"
                            :rows="requestRows.shift" :loading="requestLoading.shift" :use24-hour="use24Hour"
                            empty-text="No Shift Change Requests Available."
                            @range-change="onRangeChange('shift', $event)" @withdraw="cancelRequest"
                            @open-log="openRequestLog" />

                        <RequestSection title="Weekly Off Requests"
                            :date-range="rangeLabel(requestRanges.weekoff)" :range-start="requestRanges.weekoff.start"
                            :range-end="requestRanges.weekoff.end" :columns="requestColumns.weekoff"
                            :rows="requestRows.weekoff" :loading="requestLoading.weekoff" :use24-hour="use24Hour"
                            empty-text="No Weekly Off Requests Available."
                            @range-change="onRangeChange('weekoff', $event)" @withdraw="cancelRequest"
                            @open-log="openRequestLog" />
                    </div>
                </template>

                <template v-else-if="activeTab === 'overtime'">
                    <div class="ot-section">
                        <div class="ot-section-head">
                            <div class="ot-title-wrap">
                                <h2 class="ot-section-title">Overtime Requests</h2>
                                <span class="ot-info" tabindex="0" role="img"
                                    aria-label="Raise a request for working extra hours. Overtime is compensated only after approval.">
                                    <Icon name="lucide:info" class="ot-info-icon" />
                                    <span class="ot-tooltip">Raise a request for working extra hours. Overtime is
                                        compensated only after approval.</span>
                                </span>
                            </div>
                            <button type="button" class="ot-request-btn" @click="overtimeDrawerOpen = true">
                                Request Overtime
                            </button>
                        </div>

                        <div class="ot-card">
                            <div v-if="overtimeLoading" class="ot-loading" aria-hidden="true">
                                <div v-for="i in 3" :key="i" class="ot-skeleton" />
                            </div>
                            <div v-else-if="!overtimeRows.length" class="ot-empty">No Overtime Requests Available.</div>
                            <DataTable v-else :columns="overtimeColumns" :rows="overtimeRows" :use24-hour="use24Hour"
                                @withdraw="withdrawOvertime" />
                        </div>
                        <p v-if="overtimeError" class="ot-page-error">{{ overtimeError }}</p>
                    </div>
                </template>
            </div>

            <!-- Regularisation / Partial day request -->
            <RequestAttendanceRegularization :open="showRegulariseModal"
                :selected-date="regulariseDateLabel" :shift="regulariseShift"
                :remaining-balance="regularisationRemaining" :used="regularisationUsed" :limit="regularisationLimit"
                :period-label="regularisationPeriodLabel" :logs="regulariseLogs"
                :require-note="regularisationReasonRequired" :submitting="regulariseSubmitting"
                :error="regulariseError" :on-close="closeRegulariseModal" :on-submit="submitRegularisation" />
            <PartialDayDrawer v-model="showPartialDayDrawer" :initial-date="partialDayDate" :max-minutes="partialDayMaxMinutes" @submitted="onPartialDaySubmitted" />
            <OvertimeRequestDrawer v-model="overtimeDrawerOpen" @submitted="onOvertimeSubmitted" />
            <EmployeeAttendancePolicyModal v-model="showPolicyModal" />

        </div>
    </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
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
import RequestSection from '../../../components/attendance/RequestSection.vue'
import DataTable from '../../../components/attendance/DataTable.vue'
import RequestAttendanceRegularization from '../../../components/attendance/RequestAttendanceRegularization.vue'
import PartialDayDrawer from '../../../components/attendance/PartialDayDrawer.vue'
import OvertimeRequestDrawer from '../../../components/attendance/OvertimeRequestDrawer.vue'
import EmployeeAttendancePolicyModal from '../../../components/attendance/EmployeeAttendancePolicyModal.vue'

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

const pageStyle = {
    '--bg': 'rgba(255, 255, 255, 0.06)',
    '--surface': 'rgba(255, 255, 255, 0.06)',
    '--surface-2': 'rgba(255, 255, 255, 0.08)',
    '--surface-hover': 'rgba(255, 255, 255, 0.12)',
    '--border': 'rgba(255, 255, 255, 0.15)',
    '--text': '#e3e8eb',
    '--text-muted': 'rgba(255, 255, 255, 0.60)',
    '--primary': '#4aff7a',
    '--primary-strong': '#3ad967',
    '--info-bg': 'rgba(74,255,122,0.10)',
    '--toggle-track': 'rgba(255, 255, 255, 0.18)',
    '--pagination-disabled': 'rgba(255, 255, 255, 0.30)',
    minHeight: 'calc(100vh - 60px)',
}

const use24Hour = ref(true)
if (import.meta.client) {
    try {
        const stored = localStorage.getItem('hrms.attendance.use24Hour')
        if (stored === '0') use24Hour.value = false
    } catch { /* ignore storage errors */ }
}

const toggle24Hour = () => {
    use24Hour.value = !use24Hour.value
    if (import.meta.client) {
        try { localStorage.setItem('hrms.attendance.use24Hour', use24Hour.value ? '1' : '0') } catch { /* ignore */ }
    }
}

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
const periodFilters = computed(() => [...getAttendancePeriodFilters(now), { id: 'custom', label: 'Custom', kind: 'custom' }])
const selectedPeriod = ref('30d')
const showCustomRange = ref(false)
const customStart = ref('')
const customEnd = ref('')
const customApplied = ref('')
const periodBarRef = ref(null)
const logRows = computed(() => clockStore.logRows)
const logsLoading = computed(() => clockStore.logsLoading)
const logsError = computed(() => clockStore.logsError)

const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

const selectedPeriodLabel = computed(() => {
    if (selectedPeriod.value === '30d') {
        return `Last 30 Days · ${MONTH_FULL[now.getMonth()]} ${now.getFullYear()}`
    }
    if (selectedPeriod.value === 'custom') {
        if (customApplied.value?.startsWith('custom:')) {
            const [, s, e] = customApplied.value.split(':')
            return `Custom · ${s} to ${e}`
        }
        return 'Custom Range'
    }
    const [y, m] = selectedPeriod.value.split('-').map(Number)
    return `${MONTH_FULL[m - 1]} ${y}`
})

const selectPeriod = (id) => {
    selectedPeriod.value = id
    if (id === 'custom') showCustomRange.value = true
}

const applyCustomRange = async () => {
    if (!customStart.value || !customEnd.value) return
    const start = customStart.value <= customEnd.value ? customStart.value : customEnd.value
    const end = customStart.value <= customEnd.value ? customEnd.value : customStart.value
    customApplied.value = `custom:${start}:${end}`
    selectedPeriod.value = 'custom'
    showCustomRange.value = false
    await clockStore.fetchAttendanceLogs({ periodId: customApplied.value })
    await nextTick()
    periodBarRef.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

watch(selectedPeriod, (periodId) => {
    if (periodId === 'custom') return
    showCustomRange.value = false
    clockStore.fetchAttendanceLogs({ periodId })
}, { immediate: true })

watch(() => auth.employee || auth.user?.id, (id) => {
    if (id) clockStore.fetchAttendanceLogs({ periodId: selectedPeriod.value === 'custom' ? (customApplied.value || '30d') : selectedPeriod.value })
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
const showPolicyModal = ref(false)
const partialDayDate = ref('')
const partialDayMaxMinutes = computed(() => 540)

/* Regularisation entitlement comes from the resolved TTP + own request count */
const regularisationLimit = ref(0)
const regularisationUsed = ref(0)
const regularisationRemaining = ref(0)
const regularisationPeriodLabel = ref('This month')
const regularisationReasonRequired = ref(false)
const regularisationReasonOptions = ref([])
const remoteFlags = ref({ workFromHome: false })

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
        }

        const { start, end, label } = periodForDate(frequency, targetDateKey)
        regularisationPeriodLabel.value = label

        // Count used requests in the resolved period. For MONTH, prefer backend usage count
        // but keep TTP limit as source of truth to avoid policy-source mismatch.
        let used = 0
        const countUsedFromList = async () => {
            const { data: listData } = await $api.get('/attendance/regularise', { params: { employee_id: employeeId } })
            return (listData?.regularisations || []).filter((item) => {
                const status = String(item.status || '').toUpperCase()
                if (!['PENDING', 'APPROVED', 'IN_PROGRESS'].includes(status)) return false
                const key = dateKeyLike(item.date || item.created_at)
                if (!key) return false
                const at = new Date(`${key}T00:00:00`)
                return !Number.isNaN(at.getTime()) && at >= start && at < end
            }).length
        }

        if (frequency === 'MONTH') {
            const month = targetDateKey ? targetDateKey.slice(0, 7) : new Date().toISOString().slice(0, 7)
            try {
                const { data: usage } = await $api.get('/attendance/regularise/usage', { params: { employee_id: employeeId, month } })
                const usedVal = Number(usage?.used ?? usage?.data?.used)
                if (Number.isFinite(usedVal)) used = Math.max(0, usedVal)
                else used = await countUsedFromList()
            } catch {
                used = await countUsedFromList()
            }
        } else {
            used = await countUsedFromList()
        }

        regularisationUsed.value = used
        regularisationLimit.value = hasLimit ? limit : 0
        regularisationRemaining.value = hasLimit ? Math.max(0, limit - used) : 999
    } catch (err) {
        console.error('[Regularisation] balance load failed:', err)
    }
}

/* ---- Submitted attendance requests (own) ---- */
const requestsError = ref('')
const cancellingId = ref('')

const REQUEST_TYPES = ['wfh', 'regularization', 'partial', 'shift', 'weekoff']

const requestRows = reactive({
    wfh: [],
    regularization: [],
    partial: [],
    shift: [],
    weekoff: [],
})

const requestLoading = reactive({
    wfh: false,
    regularization: false,
    partial: false,
    shift: false,
    weekoff: false,
})

function localDateKey(date) {
    const d = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(d.getTime())) return ''
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function dateKeyLike(value) {
    const s = String(value || '')
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (m) return `${m[1]}-${m[2]}-${m[3]}`
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
    return localDateKey(s)
}

function shiftDate(base, days) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate())
    d.setDate(d.getDate() + days)
    return d
}

function formatRangeDate(key) {
    if (!key) return ''
    const d = new Date(`${key}T00:00:00`)
    return Number.isNaN(d.getTime())
        ? key
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const requestRangeBase = new Date()
const defaultRangeStart = localDateKey(shiftDate(requestRangeBase, -30))
const defaultRangeEnd = localDateKey(shiftDate(requestRangeBase, 14))

const requestRanges = reactive(
    Object.fromEntries(REQUEST_TYPES.map((type) => [type, { start: defaultRangeStart, end: defaultRangeEnd }]))
)

function rangeLabel(range) {
    if (!range?.start || !range?.end) return ''
    return `${formatRangeDate(range.start)} - ${formatRangeDate(range.end)}`
}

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

async function fetchRequests(type) {
    const { $api } = useNuxtApp()
    requestLoading[type] = true
    requestsError.value = ''
    try {
        const range = requestRanges[type]
        const { data } = await $api.get('/attendance/requests', {
            params: { type, from: range.start, to: range.end },
        })
        requestRows[type] = Array.isArray(data?.items) ? data.items : []
    } catch (err) {
        requestRows[type] = []
        requestsError.value = err?.response?.data?.error || err?.message || 'Failed to load attendance requests'
    } finally {
        requestLoading[type] = false
    }
}

function fetchAllRequests() {
    return Promise.all(REQUEST_TYPES.map((type) => fetchRequests(type)))
}

function onRangeChange(type, range) {
    requestRanges[type] = { start: range?.start || '', end: range?.end || '' }
    fetchRequests(type)
}

async function cancelRequest(request) {
    if (!request?.id || cancellingId.value) return
    const kind = String(request.kind || '').toUpperCase()
    const label = kind === 'PARTIAL_DAY' ? 'partial day' : kind === 'ON_DUTY' ? 'on-duty' : 'regularisation'
    if (!window.confirm(`Withdraw this ${label} request?`)) return
    cancellingId.value = request.id
    const toast = useToast()
    try {
        const { $api } = useNuxtApp()
        const cancelUrl = kind === 'REGULARISATION'
            ? `/attendance/regularise/${request.id}/cancel`
            : `/attendance/on-duty/${request.id}/cancel`
        await $api.post(cancelUrl, { reason: 'Withdrawn by employee' })
        toast.success({ title: 'Request withdrawn', message: `Your ${label} request was withdrawn.`, timeout: 2500 })
        const type = kind === 'REGULARISATION' ? 'regularization' : kind === 'PARTIAL_DAY' ? 'partial' : 'wfh'
        await fetchRequests(type)
    } catch (err) {
        const message = err?.response?.data?.error || err?.message || 'Could not withdraw request'
        toast.error({ title: 'Withdraw failed', message, timeout: 3000 })
    } finally {
        cancellingId.value = ''
    }
}

function openRequestLog(row) {
    const d = new Date(row?.date)
    if (!Number.isNaN(d.getTime())) {
        selectedPeriod.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    }
    setTab('logs')
}

watch(activeTab, (tab) => {
    if (tab === 'requests') fetchAllRequests()
    if (tab === 'overtime') fetchOvertime()
})

/* ---- Overtime requests (own) ---- */
const overtimeDrawerOpen = ref(false)
const overtimeRows = ref([])
const overtimeLoading = ref(false)
const overtimeError = ref('')

const overtimeColumns = [
    { key: 'dates', label: 'DATE(S)', type: 'date-range', minWidth: '160px' },
    { key: 'hoursPerDay', label: 'OVERTIME HOURS', minWidth: '150px' },
    { key: 'note', label: 'NOTE', type: 'muted', minWidth: '220px' },
    { key: 'status', label: 'STATUS', type: 'status', minWidth: '120px' },
    { key: 'lastActionBy', label: 'LAST ACTION BY', type: 'last-action', minWidth: '180px' },
    { key: 'nextApprover', label: 'NEXT APPROVER', minWidth: '150px' },
    { key: 'actions', label: 'ACTIONS', type: 'actions', minWidth: '110px' },
]

function formatOvertimeDay(value) {
    if (!value) return ''
    const d = new Date(value)
    return Number.isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function mapOvertimeRow(item) {
    const from = formatOvertimeDay(item.fromDate || item.fromDateValue)
    const to = formatOvertimeDay(item.toDate || item.toDateValue)
    return {
        id: item.id,
        kind: 'OVERTIME',
        dates: from && to && from !== to ? `${from} - ${to}` : (from || to || '—'),
        hoursPerDay: item.hoursPerDay || '—',
        note: item.note || '',
        status: item.status,
        lastActionBy: item.lastActionBy || null,
        nextApprover: item.nextApprover || '',
    }
}

async function fetchOvertime() {
    overtimeLoading.value = true
    overtimeError.value = ''
    try {
        const { $api } = useNuxtApp()
        const { data } = await $api.get('/attendance/overtime-requests')
        overtimeRows.value = (Array.isArray(data?.items) ? data.items : []).map(mapOvertimeRow)
    } catch (err) {
        overtimeRows.value = []
        overtimeError.value = err?.response?.data?.error || err?.message || 'Failed to load overtime requests'
    } finally {
        overtimeLoading.value = false
    }
}

function onOvertimeSubmitted(row) {
    if (row && row.id) {
        overtimeRows.value = [mapOvertimeRow(row), ...overtimeRows.value]
    } else {
        fetchOvertime()
    }
}

async function withdrawOvertime(row) {
    if (!row?.id) return
    if (!window.confirm('Withdraw this overtime request?')) return
    const toast = useToast()
    try {
        const { $api } = useNuxtApp()
        await $api.patch(`/attendance/overtime-requests/${row.id}/withdraw`, {})
        toast.success({ title: 'Overtime request withdrawn', timeout: 2500 })
        await fetchOvertime()
    } catch (err) {
        const message = err?.response?.data?.error || err?.message || 'Could not withdraw request'
        toast.error({ title: 'Withdraw failed', message, timeout: 3000 })
    }
}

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
        partialDayDate.value = ''
        showPartialDayDrawer.value = true
        return
    }
    if (id === 'attendance-policy') {
        showPolicyModal.value = true
        return
    }
    toast.info({
        title: 'Action',
        message: 'This action is not available in this portal yet.',
        timeout: 2500,
    })
}

const openPartialDay = (row) => {
    openMenuId.value = null
    partialDayDate.value = row?.dateKey || ''
    showPartialDayDrawer.value = true
}

const closeRegulariseModal = () => {
    showRegulariseModal.value = false
    regulariseError.value = ''
}

const onPartialDaySubmitted = async () => {
  showPartialDayDrawer.value = false
  await fetchAllRequests()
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
        await fetchAllRequests()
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
    if (activeTab.value === 'requests') fetchAllRequests()
    if (activeTab.value === 'overtime') fetchOvertime()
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
.attendance-page {
    color: #e3e8eb;
}

.logs-heading {
    margin: 0;
    font-size: 22px;
    font-weight: 400;
    line-height: 1.2;
    color: var(--text, #e3e8eb);
}

.hour-format {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: var(--text, #e3e8eb);
    cursor: pointer;
    user-select: none;
}

.hour-toggle {
    position: relative;
    width: 38px;
    height: 20px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: var(--toggle-track, #26476a);
    cursor: pointer;
    transition: background .15s ease;
}

.hour-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    transition: transform .15s ease;
}

.hour-toggle.on {
    background: #4aff7a;
}

.hour-toggle.on .hour-knob {
    transform: translateX(18px);
    background: #0d151c;
}

.requests-error {
    padding: 10px 12px;
    border: 1px solid rgba(240, 123, 123, .35);
    border-radius: 4px;
    background: rgba(240, 123, 123, .1);
    color: #f07b7b;
    font-size: 13px;
}

.ot-section {
    margin-top: 28px;
    --surface: rgba(255, 255, 255, 0.06);
    --surface-2: rgba(255, 255, 255, 0.08);
    --border: rgba(255, 255, 255, 0.15);
    --text: #e3e8eb;
    --text-muted: rgba(255, 255, 255, 0.60);
    --primary-text: #4aff7a;
    --btn-primary: #4aff7a;
    --warn: #ed8537;
    --info-icon: rgba(255, 255, 255, 0.60);
}

.ot-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}

.ot-title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.ot-section-title {
    margin: 0;
    font-size: 26px;
    font-weight: 400;
    color: var(--text, #e3e8eb);
    line-height: 1.2;
}

.ot-info {
    position: relative;
    display: inline-flex;
    align-items: center;
    color: var(--info-icon, #94b0bd);
    cursor: help;
    outline: none;
}

.ot-info-icon {
    width: 16px;
    height: 16px;
}

.ot-tooltip {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 0;
    z-index: 20;
    width: 260px;
    padding: 8px 10px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 8px;
    background: var(--surface, #0f1d2b);
    color: var(--text, #e3e8eb);
    font-size: 12px;
    line-height: 1.4;
    box-shadow: 0 8px 24px rgba(0, 0, 0, .45);
    opacity: 0;
    visibility: hidden;
    transition: opacity .12s ease;
}

.ot-info:hover .ot-tooltip,
.ot-info:focus .ot-tooltip {
    opacity: 1;
    visibility: visible;
}

.ot-request-btn {
    flex-shrink: 0;
    padding: 10px 16px;
    border: 0;
    border-radius: 8px;
    background: var(--btn-primary, #4aff7a);
    color: #0d151c;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: filter .15s ease;
}

.ot-request-btn:hover {
    filter: brightness(1.05);
}

.ot-card {
    margin-top: 36px;
    padding: 16px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 8px;
    background: var(--surface, rgba(255, 255, 255, 0.06));
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
}

.ot-empty {
    display: flex;
    align-items: center;
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid var(--primary-text, #4aff7a);
    border-radius: 8px;
    color: var(--primary-text, #4aff7a);
    font-size: 14px;
}

.ot-loading {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.ot-skeleton {
    height: 56px;
    border-radius: 4px;
    background: linear-gradient(90deg, rgba(255, 255, 255, .04), rgba(255, 255, 255, .08), rgba(255, 255, 255, .04));
    background-size: 200% 100%;
    animation: ot-shimmer 1.2s ease-in-out infinite;
}

@keyframes ot-shimmer {
    from { background-position: 200% 0; }
    to { background-position: -200% 0; }
}

.ot-page-error {
    margin-top: 12px;
    color: #e5604d;
    font-size: 13px;
}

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
