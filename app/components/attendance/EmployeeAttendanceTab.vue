<template>
    <div data-testid="employee-attendance-content"
        class="flex flex-col gap-2 flex-1 min-h-0">
        <!-- Loading -->
        <div v-if="loading" class="flex items-center justify-center h-full w-full">
            <UiLoader />
        </div>

        <template v-else>
            <div class="flex flex-col gap-2">
                <div ref="periodBarRef" class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mt-2">
                    <div class="shrink-0">
                        <p class="text-[11px] uppercase tracking-[0.2em] text-white/40 font-semibold mb-0.5">Selected period</p>
                        <p class="text-lg md:text-xl font-semibold text-white">{{ selectedPeriodLabel }}</p>
                    </div>
                    <div class="flex flex-wrap items-center justify-start md:justify-end gap-2.5">
                        <button v-for="p in periodFilters" :key="p.id" type="button"
                            @click="selectPeriod(p.id)"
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

                <div class="relative z-20 flex flex-wrap items-center gap-2 rounded-lg bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg px-4 py-3">
                    <div class="relative min-w-[220px] flex-1">
                        <Icon name="ion:search" class="absolute left-3 top-1/2 -translate-y-1/2 text-lg text-white/40" />
                        <input v-model="search" type="text" placeholder="Search employee name, email..."
                            class="w-full rounded-lg border border-white/15 bg-black/20 py-2 pl-10 pr-3 text-sm text-white/90 placeholder-white/40 outline-none transition focus:border-emerald-300/60" />
                    </div>
                    <EmployeesFilterDropdown v-model="selectedDepartments" :options="deptOptions" title="Department" />
                    <EmployeesFilterDropdown v-model="selectedSubDepartments" :options="subDeptOptions" title="Sub Department" />
                    <input v-model="filterStartDate" type="date" class="h-[38px] rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white [color-scheme:dark] outline-none transition focus:border-emerald-300/60" aria-label="Start Date" />
                    <input v-model="filterEndDate" type="date" class="h-[38px] rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white [color-scheme:dark] outline-none transition focus:border-emerald-300/60" aria-label="End Date" />
                    <select v-model="filterPenalty" class="h-[38px] rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white/90 outline-none transition focus:border-emerald-300/60 min-w-[150px]">
                        <option v-for="p in penaltyOptions" :key="p.value" :value="p.value" class="bg-neutral-900">{{ p.label }}</option>
                    </select>
                    <UiButton size="xs" color="#4aff7a" text="Reset" prepend-icon="ion:close-circle-outline"
                        @click="resetFilters" :disabled="!hasActiveFilters" />
                </div>
            </div>
            <div v-if="store.error" class="rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
                <Icon name="lucide:alert-circle" class="w-4 h-4 shrink-0" />
                <span class="min-w-0">{{ store.error }}</span>
                <button type="button" class="ml-auto text-xs font-semibold rounded-lg border border-rose-300/40 px-3 py-1 hover:bg-rose-500/20 transition" @click="fetchPeriod(selectedPeriod === 'custom' ? (customApplied || '30d') : selectedPeriod)">Retry</button>
            </div>
            <!-- Attendance Log (same UI as employee attendance logs) -->
            <div class="rounded-lg bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg overflow-hidden mt-2">
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse min-w-[900px]" data-testid="admin-attendance-logs-table">
                        <thead class="uppercase text-[11px] text-white/50 tracking-[0.18em] border-b border-white/10">
                            <tr>
                                <th class="px-4 py-3">Employee</th>
                                <th class="px-4 py-3 w-40">Date</th>
                                <th class="px-4 py-3">Effective Hours</th>
                                <th class="px-4 py-3">Break Taken</th>
                                <th class="px-4 py-3">Gross Hours</th>
                                <th class="px-4 py-3">Arrival</th>
                                <th class="px-4 py-3 w-16 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-white/5">
                            <tr v-for="att in filteredRows" :key="att.id || (att.employee_id + att._date)" class="hover:bg-white/5 transition">
                                <td class="px-4 py-3">
                                    <button type="button" class="flex items-center gap-2 min-w-0 text-left hover:opacity-90" @click="openEmployeeLogs(att)">
                                        <div class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold bg-white/10 border border-white/15 shrink-0 text-white/85">{{ employeeInitials(att.employee) }}</div>
                                        <div class="min-w-0">
                                            <div class="text-sm text-white/90 font-medium truncate underline-offset-2 hover:underline">{{ att.employee?.first_name }} {{ att.employee?.last_name }}</div>
                                            <div class="text-[11px] text-white/45 truncate">{{ att.employee?.email || '—' }}</div>
                                        </div>
                                    </button>
                                </td>
                                <td class="px-4 py-3 whitespace-nowrap">
                                    <span class="text-sm text-white/90">{{ formatFullDate(att._date) }}</span>
                                    <span v-if="isHolidayRow(att)" class="ml-2 inline-flex items-center max-w-[160px] truncate px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-200 border border-emerald-400/40">Holiday</span>
                                    <span v-if="isWeekOffRow(att)" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-fuchsia-500/10 text-fuchsia-100 border border-fuchsia-400/60">W-OFF</span>
                                    <span v-if="isLeaveRow(att)" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/20">LEAVE</span>
                                    <span v-if="regStatus(att) === 'APPROVED' || att?.status === 'REGULARISED'" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-200 border border-sky-400/40">Reg</span>
                                    <span v-if="regStatus(att) === 'PENDING'" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/25">Reg Pending</span>
                                    <span v-if="isLate(att)" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 text-orange-200 border border-orange-400/50">Late</span>
                                    <span v-if="penaltyValue(att) > 0 || att?.is_penalized" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-200 border border-rose-400/50" :title="penaltyTitle(att)">Penalty</span>
                                    <span v-if="String(att?.mode || '').toUpperCase() === 'ON_DUTY'" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-200 border border-indigo-400/40">On Duty</span>
                                </td>
                                <td v-if="isFullDayOff(att)" colspan="4" class="px-4 py-3 text-sm font-semibold text-white/60 text-center">{{ fullDayLabel(att) }}</td>
                                <template v-else>
                                    <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ effectiveHours(att) }}</td>
                                    <td class="px-4 py-3 text-sm text-white/70">{{ breakTaken(att) }}</td>
                                    <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ grossHours(att) }}</td>
                                    <td class="px-4 py-3 text-sm">
                                        <span v-if="regStatus(att) === 'APPROVED'" class="inline-flex items-center gap-1 text-sky-300 font-medium">
                                            <span class="w-1.5 h-1.5 rounded-full bg-sky-400" />
                                            Regularised
                                        </span>
                                        <span v-else-if="regStatus(att) === 'PENDING'" class="text-amber-300/90 font-medium">Reg Pending</span>
                                        <span v-else-if="String(att?.mode || '').toUpperCase() === 'ON_DUTY'" class="inline-flex items-center gap-1 text-indigo-300 font-medium">
                                            <span class="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                                            On Duty
                                        </span>
                                        <span v-else-if="isLate(att)" class="inline-flex items-center gap-1 font-medium text-amber-400/90">
                                            {{ arrivalLabel(att) }}
                                        </span>
                                        <span v-else-if="att.check_in" class="inline-flex items-center gap-1 text-emerald-400/90 font-medium">
                                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                            On Time
                                        </span>
                                        <span v-else class="text-white/45">—</span>
                                    </td>
                                </template>
                                <td class="px-4 py-3 text-right relative">
                                    <button type="button" class="p-1.5 rounded-lg text-white/55 hover:text-white hover:bg-white/10 transition"
                                        @click.stop="toggleRowMenu(att)" :aria-label="'Actions for ' + (att._date || '')">
                                        <Icon name="lucide:more-horizontal" class="w-5 h-5" />
                                    </button>
                                    <div v-if="openMenuId === rowMenuKey(att)"
                                        class="absolute right-2 top-full z-30 mt-1 w-[320px] rounded-lg border border-white/15 bg-[#14161c] shadow-[0_16px_40px_rgba(0,0,0,0.55)] overflow-hidden text-left"
                                        @click.stop>
                                        <div class="px-4 pt-3 pb-2 border-b border-white/10">
                                            <p class="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold">{{ formatFullDate(att._date) }}</p>
                                        </div>
                                        <nav class="py-1.5" aria-label="Attendance row actions">
                                            <button type="button" class="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.07] disabled:opacity-40 disabled:cursor-not-allowed"
                                                :disabled="!canRegularise(att)" @click="openRegulariseFromMenu(att)">
                                                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">
                                                    <Icon name="lucide:clipboard-list" class="h-4 w-4" />
                                                </span>
                                                <span class="flex-1">
                                                    <span class="block text-sm font-medium text-white/85 group-hover:text-white">Regularize</span>
                                                    <span class="block text-[11px] text-white/40">Adjust logs for this day</span>
                                                </span>
                                                <Icon name="lucide:chevron-right" class="h-4 w-4 text-white/25 group-hover:text-white/60 transition" />
                                            </button>
                                        </nav>
                                        <div class="px-4 py-2.5 border-y border-white/10 bg-white/[0.03]">
                                            <p class="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold">Clock In / Clock Out Time</p>
                                        </div>
                                        <ul class="px-3 py-3 space-y-2">
                                            <li class="flex items-center justify-between gap-2 text-sm">
                                                <span class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-400" /><span class="text-emerald-300/90 font-medium">Clock In</span></span>
                                                <span class="font-mono text-xs text-white/70">{{ formatTime(att.check_in) || '—' }}</span>
                                            </li>
                                            <li class="flex items-center justify-between gap-2 text-sm">
                                                <span class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full shrink-0 bg-rose-400" /><span class="text-rose-300/90 font-medium">Clock Out</span></span>
                                                <span class="font-mono text-xs text-white/70">{{ formatTime(att.check_out) || '—' }}</span>
                                            </li>
                                        </ul>
                                        <div class="border-t border-white/10 px-4 py-3 grid grid-cols-3 gap-3 text-sm">
                                            <div><p class="text-white/40 text-[10px] uppercase tracking-wide">Total Gross</p><p class="font-medium">{{ grossHours(att) }}</p></div>
                                            <div><p class="text-white/40 text-[10px] uppercase tracking-wide">Effective</p><p class="font-medium">{{ effectiveHours(att) }}</p></div>
                                            <div><p class="text-white/40 text-[10px] uppercase tracking-wide">Total Break</p><p class="font-medium">{{ breakTaken(att) }}</p></div>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                            <tr v-if="!filteredRows.length">
                                <td colspan="7" class="px-4 py-10 text-center text-sm text-white/45">{{ store.error ? 'Unable to load attendance — see the error above.' : 'No attendance records for this period.' }}</td>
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

    <!-- Employee logs drawer (same data/format as /employee/attendance/logs) -->
    <Teleport to="body">
        <div v-if="showEmployeeLogs" class="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" @click.self="closeEmployeeLogs">
            <div class="h-full w-full max-w-6xl bg-[#111318] border-l border-white/15 shadow-2xl overflow-hidden flex flex-col">
                <div class="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10">
                    <div class="min-w-0">
                        <p class="text-[11px] uppercase tracking-[0.2em] text-white/40 font-semibold mb-1">Employee Attendance Logs</p>
                        <h3 class="text-lg font-semibold text-white/90 truncate">{{ selectedEmployee?.name || 'Employee' }}</h3>
                        <p class="text-xs text-white/45 truncate">{{ selectedEmployee?.email || '' }}</p>
                        <p class="text-xs text-white/50 mt-1">{{ selectedEmployeePeriodLabel }}</p>
                    </div>
                    <button type="button" class="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition" @click="closeEmployeeLogs" aria-label="Close">
                        <Icon name="ion:close" class="w-5 h-5" />
                    </button>
                </div>
                <div class="flex-1 overflow-auto p-4">
                    <div v-if="selectedEmployeeLogsLoading" class="flex items-center justify-center py-16"><UiLoader /></div>
                    <div v-else-if="empLogStore.logsError" class="rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                        {{ empLogStore.logsError }}
                    </div>
                    <div v-else class="rounded-lg bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg overflow-hidden">
                        <div class="overflow-x-auto">
                            <table class="w-full text-left border-collapse min-w-[900px]">
                                <thead class="uppercase text-[11px] text-white/50 tracking-[0.18em] border-b border-white/10">
                                    <tr>
                                        <th class="px-4 py-3 w-40">Date</th>
                                        <th class="px-4 py-3">Effective Hours</th>
                                        <th class="px-4 py-3">Gross Hours</th>
                                        <th class="px-4 py-3">Arrival</th>
                                        <th class="px-4 py-3 w-16 text-right">Log</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-white/5">
                                    <tr v-for="row in selectedEmployeeLogs" :key="row.id" class="hover:bg-white/5 transition">
                                        <td class="px-4 py-3 whitespace-nowrap">
                                            <span class="text-sm text-white/90">{{ row.date }}</span>
                                            <span v-if="row.isHoliday" class="ml-2 inline-flex items-center max-w-[160px] truncate px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-200 border border-emerald-400/40" :title="row.holidayName || 'Holiday'">{{ row.holidayName || 'Holiday' }}</span>
                                            <span v-if="row.isWeekOff" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-fuchsia-500/10 text-fuchsia-100 border border-fuchsia-400/60">W-OFF</span>
                                            <span v-else-if="row.isLeave" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/20">LEAVE</span>
                                            <span v-if="row.isRegularised" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-200 border border-sky-400/40">Reg</span>
                                            <span v-else-if="row.isRegularisationPending" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/25">Reg Pending</span>
                                            <span v-else-if="row.isOnDuty" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-200 border border-indigo-400/40">On Duty</span>
                                            <span v-else-if="row.isOnDutyPending" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-400/10 text-indigo-300 border border-indigo-400/25">On Duty Pending</span>
                                            <span v-else-if="row.isPenalty" class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-200 border border-rose-400/50" :title="row.penaltyReason || 'Penalty'">Penalty</span>
                                        </td>
                                        <td v-if="row.isFullDayOff" colspan="3" class="px-4 py-3 text-sm font-semibold text-white/60 text-center">{{ row.fullDayLabel }}</td>
                                        <template v-else>
                                            <td class="px-4 py-3 text-sm text-white/85 font-medium">{{ row.effective }}</td>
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
                                        <td class="px-4 py-3 text-right text-sm text-white/70 min-w-[220px]">
                                            <div class="space-y-1 text-left">
                                                <div class="flex items-center justify-between gap-3"><span class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400" /><span class="text-emerald-300/90">Clock In</span></span><span class="font-mono text-xs text-white/70">{{ (row.history || []).find(e=>e.type==='CLOCK_IN')?.time || '—' }}</span></div>
                                                <div class="flex items-center justify-between gap-3"><span class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-rose-400" /><span class="text-rose-300/90">Clock Out</span></span><span class="font-mono text-xs text-white/70">{{ ((row.history || []).filter(e=>e.type==='CLOCK_OUT').slice(-1)[0]?.time) || '—' }}</span></div>
                                                <div class="pt-1 text-[11px] text-white/45">Total Break: <span class="text-white/70">{{ row.historyTotalBreak || row.breakTaken || '—' }}</span></div>
                                            </div>
                                        </td>
                                    </tr>
                                    <tr v-if="!selectedEmployeeLogs.length">
                                        <td colspan="5" class="px-4 py-10 text-center text-sm text-white/45">No attendance records for this period.</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup>
import { computed, reactive, ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useAttendanceStore } from '~/stores/organization/orgAttendance.store'
import { useAttendanceRegularisationStore } from '~/stores/organization/attendanceRegularisation.store'
import { useAuthStore } from '~/stores/shared/auth.store'
import { useEmployeesStore } from '~/stores/organization/employee.store'
import { useDepartmentStore } from '~/stores/organization/department.store'
import { useEmployeeAttendanceStore as useClockAttendanceStore } from '~/stores/organization/attendance.store'
import { getAttendancePeriodFilters } from '~/data/attendanceLogMock'

const store = useAttendanceStore()
const regStore = useAttendanceRegularisationStore()
const employeesStore = useEmployeesStore()
const departmentStore = useDepartmentStore()
const empLogStore = useClockAttendanceStore()
const auth = useAuthStore()
const route = useRoute()
const employeeDeptMap = ref({})

// Resolve the organization reliably: route param is the source of truth on
// organization pages (admin tokens may not carry `organization`). The auth
// layout asynchronously hydrates auth.organization, so reading it at mount
// time can be empty and silently make every API call fail.
const organizationId = computed(() =>
    String(route.params.organization || '') ||
    auth.organization ||
    auth.admin?.organization_id ||
    auth.user?.organization_id ||
    ''
)

const loading = computed(() => store.loading)
const days = computed(() => store.days)
const now = new Date()
const periodFilters = computed(() => [...getAttendancePeriodFilters(now), { id: 'custom', label: 'Custom', kind: 'custom' }])
const selectedPeriod = ref('30d')
const showCustomRange = ref(false)
const customStart = ref('')
const customEnd = ref('')
const customApplied = ref('')
const periodBarRef = ref(null)

const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const selectedPeriodLabel = computed(() => {
    if (selectedPeriod.value === '30d') return `Last 30 Days · ${MONTH_FULL[now.getMonth()]} ${now.getFullYear()}`
    if (selectedPeriod.value === 'custom') {
        if (customApplied.value?.startsWith('custom:')) {
            const [, s, e] = customApplied.value.split(':')
            return `Custom · ${s} to ${e}`
        }
        return 'Custom Range'
    }
    const [y, m] = selectedPeriod.value.split('-').map(Number)
    return `${MONTH_FULL[(m || 1) - 1]} ${y}`
})

const selectPeriod = (id) => {
    selectedPeriod.value = id
    if (id === 'custom') showCustomRange.value = true
}

const pad2 = (n) => String(n).padStart(2, '0')
const toKey = (v) => {
    if (!v) return ''
    if (v instanceof Date) return isNaN(v.getTime()) ? '' : `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}`
    const s = String(v).trim()
    // dd/mm/yyyy (or dd-mm-yyyy) as returned inside attendance rows.
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/)
    if (dmy) return `${dmy[3]}-${pad2(dmy[2])}-${pad2(dmy[1])}`
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/)
    if (m) return m[1]
    const d = new Date(s)
    return isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
const rangeFor = (periodId) => {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (periodId === '30d') { const start = new Date(today); start.setDate(start.getDate() - 29); return { start, end: today } }
    if (String(periodId || '').startsWith('custom:')) {
        const [, s, e] = String(periodId).split(':')
        const start = s ? new Date(`${s}T00:00:00`) : today
        const endRaw = e ? new Date(`${e}T00:00:00`) : today
        const end = endRaw > today ? today : endRaw
        return { start: start > end ? end : start, end }
    }
    const [y, mo] = String(periodId || '').split('-').map(Number)
    if (!y || !mo) return { start: today, end: today }
    const start = new Date(y, mo - 1, 1); const monthEnd = new Date(y, mo, 0)
    return { start, end: monthEnd > today ? today : monthEnd }
}
const monthsBetween = (start, end) => {
    const out = []; const cur = new Date(start.getFullYear(), start.getMonth(), 1); const last = new Date(end.getFullYear(), end.getMonth(), 1)
    while (cur <= last) { out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}`); cur.setMonth(cur.getMonth() + 1) }
    return out
}

const fetchPeriod = async (periodId) => {
    // Always fetch explicitly to avoid stale-store HMR issues.
    const { $api } = useNuxtApp()
    const orgId = organizationId.value
    if (!orgId) {
        store.error = 'Organization not loaded yet. Please refresh the page.'
        store.days = []
        return
    }
    store.loading = true
    store.error = null
    try {
        const { start, end } = rangeFor(periodId)
        const months = monthsBetween(start, end)
        const results = await Promise.all(months.map((month) =>
            $api.get('/attendance/organization-monthly', {
                params: { organization_id: orgId, month },
                timeout: 60000,
            }).then(r => r.data).catch((err) => {
                console.warn('[employee-attendance] monthly fetch failed', month, err?.message)
                return { days: [], stats: null, __failed: true }
            })
        ))
        if (results.every(r => r?.__failed)) {
            throw new Error('Could not load attendance for the selected period.')
        }
        const startKey = toKey(start)
        const endKey = toKey(end)
        const byDate = new Map()
        for (const res of results) {
            for (const day of (res?.days || [])) {
                const key = toKey(day.date || day.raw_date)
                if (!key || key < startKey || key > endKey) continue
                if (!byDate.has(key)) byDate.set(key, { date: key, attendance: [] })
                const bucket = byDate.get(key)
                const existing = new Set((bucket.attendance || []).map(a => a.id || `${a.employee_id}:${key}`))
                for (const a of (day.attendance || [])) {
                    if (!a.employee_id) a.employee_id = a.employeeId || a.employee?.id || ''
                    const k = a.id || `${a.employee_id}:${key}`
                    if (!existing.has(k)) { bucket.attendance.push(a); existing.add(k) }
                }
            }
        }
        for (const d of (() => { const out=[]; const cur=new Date(start.getFullYear(),start.getMonth(),start.getDate()); const last=new Date(end.getFullYear(),end.getMonth(),end.getDate()); while(cur<=last){out.push(new Date(cur)); cur.setDate(cur.getDate()+1);} return out })()) {
            const key = toKey(d); if (!byDate.has(key)) byDate.set(key, { date: key, attendance: [] })
        }
        store.days = Array.from(byDate.values()).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        store.stats = results[results.length - 1]?.stats || results[0]?.stats || null
        store.success = true
        store.month = periodId
    } catch (err) {
        console.error('❌ Period attendance error:', err)
        store.error = err?.response?.data?.error || err.message || 'Failed to load attendance'
        store.days = []
    } finally {
        store.loading = false
    }
}

const applyCustomRange = async () => {
    if (!customStart.value || !customEnd.value) return
    const start = customStart.value <= customEnd.value ? customStart.value : customEnd.value
    const end = customStart.value <= customEnd.value ? customEnd.value : customStart.value
    customApplied.value = `custom:${start}:${end}`
    selectedPeriod.value = 'custom'
    showCustomRange.value = false
    await fetchPeriod(customApplied.value)
    await nextTick()
    periodBarRef.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

watch(selectedPeriod, (periodId) => {
    if (periodId === 'custom') return
    showCustomRange.value = false
    fetchPeriod(periodId)
}, { immediate: true })

async function loadEmployeeDepartments() {
  const orgId = organizationId.value
  if (!orgId) return
  try {
    employeesStore.organization_id = orgId
    employeesStore.page = 1
    employeesStore.limit = 500
    employeesStore.search = ''
    employeesStore.department_id = null
    await employeesStore.fetchEmployees()
    const map = {}
    for (const e of employeesStore.employees || []) {
      const assignments = e.departments || e.departmentAssignments || []
      const first = assignments[0]
      const assignedDept = first?.department
      const parentName = assignedDept?.parent?.name || ''
      const deptName = assignedDept?.name || e.department_name || e.department?.name || ''
      const isSub = !!(assignedDept?.parent_id || assignedDept?.parentId || parentName)
      map[e.id] = {
        dept: isSub ? parentName : (deptName || ''),
        sub: isSub ? deptName : (e.sub_department_name || ''),
        deptId: isSub ? (assignedDept?.parent_id || assignedDept?.parentId || '') : (assignedDept?.id || first?.department_id || first?.departmentId || ''),
        subId: isSub ? (assignedDept?.id || first?.department_id || first?.departmentId || '') : '',
      }
    }
    employeeDeptMap.value = map
  } catch (e) { console.error('[employee-attendance] loadEmployeeDepartments', e) }
}
onMounted(async () => {
    document.addEventListener('click', closeMenu)
    await loadEmployeeDepartments()
    if (organizationId.value) {
        departmentStore.organization_id = organizationId.value
        await departmentStore.fetchAllDepartments()
    }
})
onBeforeUnmount(() => document.removeEventListener('click', closeMenu))
watch(organizationId, async (v) => {
    if (v) {
        await loadEmployeeDepartments()
        departmentStore.organization_id = v
        await departmentStore.fetchAllDepartments()
        await fetchPeriod(selectedPeriod.value === 'custom' ? (customApplied.value || '30d') : selectedPeriod.value).catch(() => {})
    }
})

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
const search = ref('')
const selectedDepartments = ref([])
const selectedSubDepartments = ref([])
const filterStartDate = ref('')
const filterEndDate = ref('')
const filterPenalty = ref('all')

const allAttendanceRows = computed(() => (days.value || []).flatMap(d => (d.attendance || []).map(a => ({ ...a, _date: d.date }))))
const deptFor = (att) => {
    const m = employeeDeptMap.value[att.employee_id]
    return att.employee?.department_name || att.employee?.department?.name || att.department_name || m?.dept || ''
}
const subDeptFor = (att) => {
    const m = employeeDeptMap.value[att.employee_id]
    return att.employee?.sub_department_name || att.employee?.subDepartment?.name || att.sub_department_name || m?.sub || ''
}
const deptIdFor = (att) => employeeDeptMap.value[att.employee_id]?.deptId || att.employee?.department_id || ''
const subDeptIdFor = (att) => employeeDeptMap.value[att.employee_id]?.subId || att.employee?.sub_department_id || ''

const departments = computed(() => departmentStore.department_select.filter(d => !d.parent_id))
const subDepartments = computed(() => {
    const selected = selectedDepartments.value
    if (!selected.length) return []
    return departmentStore.department_select.filter(d => selected.includes(d.parent_id))
})
const deptOptions = computed(() => departments.value.map(d => ({ value: d.value, label: d.label })))
const subDeptOptions = computed(() => subDepartments.value.map(d => ({ value: d.value, label: d.label })))

const deptNameById = computed(() => {
    const m = new Map()
    for (const d of departmentStore.department_select || []) m.set(d.value, (d.name || d.label || '').trim())
    return m
})
const selectedDeptNames = computed(() => selectedDepartments.value.map(id => deptNameById.value.get(id)).filter(Boolean))
const selectedSubDeptNames = computed(() => selectedSubDepartments.value.map(id => deptNameById.value.get(id)).filter(Boolean))
const selectedDeptChildNames = computed(() => {
    const names = new Set()
    for (const parentId of selectedDepartments.value) {
        for (const d of (departmentStore.department_select || [])) {
            if (d.parent_id === parentId) names.add((d.name || d.label || '').trim().toLowerCase())
        }
    }
    return names
})
const hasSubDepartments = computed(() => subDeptOptions.value.length > 0 || (allAttendanceRows.value || []).some(a => subDeptFor(a)))

watch(selectedDepartments, () => {
    const allowed = new Set(
        departmentStore.department_select
            .filter(d => selectedDepartments.value.includes(d.parent_id))
            .map(d => d.value)
    )
    const pruned = selectedSubDepartments.value.filter(v => allowed.has(v))
    if (pruned.length !== selectedSubDepartments.value.length) selectedSubDepartments.value = pruned
})

const penaltyOptions = [
    { value: 'all', label: 'All Penalties' },
    { value: 'with', label: 'With Penalty' },
    { value: 'without', label: 'Without Penalty' },
]

const hasActiveFilters = computed(() =>
    !!search.value || selectedDepartments.value.length > 0 || selectedSubDepartments.value.length > 0
    || !!filterStartDate.value || !!filterEndDate.value || filterPenalty.value !== 'all'
)

const resetFilters = () => {
    search.value = ''
    selectedDepartments.value = []
    selectedSubDepartments.value = []
    filterStartDate.value = ''
    filterEndDate.value = ''
    filterPenalty.value = 'all'
}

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
function isHolidayRow(att) { return !!att?.is_holiday || att?.status === 'HOLIDAY' }
function isWeekOffRow(att) { return att?.status === 'WEEKLY_OFF' || att?.status === 'WEEK_OFF' }
function isLeaveRow(att) { return att?.status === 'LEAVE' }

const openMenuId = ref(null)
const rowMenuKey = (att) => `${att.employee_id || ''}::${att._date || ''}::${att.id || ''}`
const toggleRowMenu = (att) => {
    const key = rowMenuKey(att)
    openMenuId.value = openMenuId.value === key ? null : key
}
const openRegulariseFromMenu = (att) => {
    openMenuId.value = null
    openRegulariseModal(att, att._date)
}
const closeMenu = () => { openMenuId.value = null }

// Employee detail drawer (same log data/format as /employee/attendance/logs)
const showEmployeeLogs = ref(false)
const selectedEmployee = ref(null)
const selectedEmployeeLogs = computed(() => empLogStore.logRows || [])
const selectedEmployeeLogsLoading = computed(() => empLogStore.logsLoading)
const selectedEmployeePeriod = ref('30d')
const selectedEmployeePeriodLabel = computed(() => {
    if (selectedEmployeePeriod.value === 'custom' && customApplied.value?.startsWith('custom:')) {
        const [, s, e] = customApplied.value.split(':'); return `Custom · ${s} to ${e}`
    }
    return selectedPeriodLabel.value
})
async function fetchSelectedEmployeeLogs() {
    if (!selectedEmployee.value?.id) return
    const periodId = selectedPeriod.value === 'custom' ? (customApplied.value || '30d') : selectedPeriod.value
    selectedEmployeePeriod.value = periodId
    await empLogStore.fetchAttendanceLogs({ employeeId: selectedEmployee.value.id, periodId })
}
async function openEmployeeLogs(att) {
    selectedEmployee.value = {
        id: att?.employee_id || att?.employee?.id,
        name: `${att?.employee?.first_name || ''} ${att?.employee?.last_name || ''}`.trim() || att?.employee?.email || 'Employee',
        email: att?.employee?.email || '',
    }
    showEmployeeLogs.value = true
    await fetchSelectedEmployeeLogs()
}
function closeEmployeeLogs() { showEmployeeLogs.value = false; selectedEmployee.value = null }

const fmtMinutes = (mins) => {
    const n = Number(mins)
    if (!Number.isFinite(n) || n <= 0) return '0h 00m'
    const h = Math.floor(n / 60)
    const m = Math.round(n % 60)
    return `${h}h ${String(m).padStart(2, '0')}m`
}
const hoursToMinutes = (h) => {
    const n = Number(h)
    if (!Number.isFinite(n) || n <= 0) return 0
    return Math.round(n * 60)
}
const effectiveMinutesVal = (att) => {
    const mins = att?.effective_work_minutes ?? att?.effectiveWorkMinutes ?? att?.worked_minutes ?? att?.workedMinutes
    if (mins !== undefined && mins !== null && mins !== '') return Number(mins) || 0
    return hoursToMinutes(att?.effective_hours ?? att?.effectiveHours)
}
const grossMinutesVal = (att) => {
    const mins = att?.gross_work_minutes ?? att?.grossWorkMinutes ?? att?.gross_minutes ?? att?.grossMinutes
    if (mins !== undefined && mins !== null && mins !== '') return Number(mins) || 0
    const hrs = att?.gross_hours ?? att?.grossHours
    if (hrs !== undefined && hrs !== null && hrs !== '') return hoursToMinutes(hrs)
    return effectiveMinutesVal(att) + Math.max(0, Number(att?.break_minutes ?? att?.breakMinutes ?? 0) || 0)
}
const breakMinutesVal = (att) => {
    const mins = att?.break_minutes ?? att?.breakMinutes
    if (mins !== undefined && mins !== null && mins !== '') return Math.max(0, Number(mins) || 0)
    return Math.max(0, grossMinutesVal(att) - effectiveMinutesVal(att))
}
const effectiveHours = (att) => {
    const m = effectiveMinutesVal(att)
    return m > 0 ? fmtMinutes(m) : '0h 00m'
}
const breakTaken = (att) => {
    const m = breakMinutesVal(att)
    return m > 0 ? fmtMinutes(m) : '—'
}
const grossHours = (att) => {
    const m = grossMinutesVal(att)
    return m > 0 ? fmtMinutes(m) : '—'
}
const isFullDayOff = (att) => isWeekOffRow(att) || isHolidayRow(att) || isLeaveRow(att)
const fullDayLabel = (att) => isHolidayRow(att) ? 'Holiday' : (isWeekOffRow(att) ? 'Week Off' : 'Leave')
const isLate = (att) => {
    const mins = Number(att?.late_arrival_minutes ?? att?.lateArrivalMinutes ?? 0)
    return mins > 0 || String(att?.status || '').toUpperCase() === 'LATE'
}
const arrivalLabel = (att) => {
    const mins = Number(att?.late_arrival_minutes ?? att?.lateArrivalMinutes ?? 0)
    return mins > 0 ? `${mins}m Late` : 'Late'
}

const toDateKey = (v) => {
    if (!v) return ''
    if (v instanceof Date) {
        if (isNaN(v.getTime())) return ''
        return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`
    }
    const s = String(v).trim()
    // dd/mm/yyyy from backend display format
    const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`
    // plain YYYY-MM-DD
    const plain = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (plain) return `${plain[1]}-${plain[2]}-${plain[3]}`
    // ISO with time: preserve local business day (IST) to avoid UTC shift
    const d = new Date(s)
    if (isNaN(d.getTime())) return ''
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const filteredRows = computed(() => {
    const q = search.value.trim().toLowerCase()
    const selectedDeptNameSet = new Set(selectedDeptNames.value.map(n => n.toLowerCase()))
    const selectedSubDeptNameSet = new Set(selectedSubDeptNames.value.map(n => n.toLowerCase()))

    // build universe of employees to synthesize missing-day rows (like employee log)
    const employeeUniverse = new Map()
    for (const [id, meta] of Object.entries(employeeDeptMap.value || {})) {
        employeeUniverse.set(id, { id, _meta: meta })
    }
    for (const day of (days.value || [])) {
        for (const att of (day.attendance || [])) {
            if (!att?.employee_id) continue
            if (!employeeUniverse.has(att.employee_id)) {
                employeeUniverse.set(att.employee_id, { id: att.employee_id, first_name: att.employee?.first_name || '', last_name: att.employee?.last_name || '', email: att.employee?.email || '' })
            } else {
                const ex = employeeUniverse.get(att.employee_id)
                if (att.employee) { ex.first_name = ex.first_name || att.employee.first_name; ex.last_name = ex.last_name || att.employee.last_name; ex.email = ex.email || att.employee.email; }
            }
        }
    }

    return (days.value || []).flatMap(day => {
        const dayKey = toDateKey(day.date)
        if (filterStartDate.value && dayKey < filterStartDate.value) return []
        if (filterEndDate.value && dayKey > filterEndDate.value) return []
        const byEmp = new Map((day.attendance || []).map(a => [a.employee_id, a]))
        const rows = []
        for (const [empId, empMeta] of employeeUniverse.entries()) {
            const att = byEmp.get(empId) || {
                id: `empty-${empId}-${dayKey}`,
                employee_id: empId,
                employee: { id: empId, first_name: empMeta.first_name || '', last_name: empMeta.last_name || '', email: empMeta.email || '' },
                status: '',
                logs: [],
                check_in: '',
                check_out: '',
            }
            rows.push(att)
        }
        // include any attendance records whose employee wasn't in universe (safety)
        for (const att of (day.attendance || [])) {
            if (!employeeUniverse.has(att.employee_id)) rows.push(att)
        }
        return rows.filter(att => {
            const name = `${att.employee?.first_name || ''} ${att.employee?.last_name || ''}`.trim().toLowerCase()
            const email = (att.employee?.email || '').toLowerCase()
            if (q && !name.includes(q) && !email.includes(q)) return false
            const dept = (deptFor(att) || '').trim()
            const sub = (subDeptFor(att) || '').trim()
            const deptKey = dept.toLowerCase()
            const subKey = sub.toLowerCase()
            const rowDeptId = deptIdFor(att)
            const rowSubId = subDeptIdFor(att)
            if (selectedDepartments.value.length) {
                const deptMatch = (rowDeptId && selectedDepartments.value.includes(rowDeptId)) || selectedDeptNameSet.has(deptKey)
                const subMatch = selectedSubDepartments.value.length
                    ? ((rowSubId && selectedSubDepartments.value.includes(rowSubId)) || selectedSubDeptNameSet.has(subKey) || (!subKey && selectedSubDeptNameSet.has(deptKey)))
                    : false
                if (selectedSubDepartments.value.length) {
                    if (!subMatch) return false
                } else {
                    // exact dept only; rows that belong to a child sub-dept of selected parent are excluded
                    if (!deptMatch) return false
                    if (subKey && selectedDeptChildNames.value.has(subKey)) return false
                    if (rowSubId) return false
                }
            } else if (selectedSubDepartments.value.length) {
                const subMatch = (rowSubId && selectedSubDepartments.value.includes(rowSubId)) || selectedSubDeptNameSet.has(subKey) || (!subKey && selectedSubDeptNameSet.has(deptKey))
                if (!subMatch) return false
            }
            const p = penaltyValue(att)
            if (filterPenalty.value === 'with' && p <= 0) return false
            if (filterPenalty.value === 'without' && p > 0) return false
            return true
        }).map(att => {
            return {
                ...att,
                _date: dayKey || toDateKey(day.date),
                _dept: deptFor(att) || '—',
                _subDept: subDeptFor(att) || '—',
            }
        })
    }).sort((a, b) => {
        const da = a._date ? new Date(`${a._date}T00:00:00`).getTime() : 0
        const db = b._date ? new Date(`${b._date}T00:00:00`).getTime() : 0
        if (db !== da) return db - da
        const an = `${a.employee?.first_name || ''} ${a.employee?.last_name || ''}`.trim().toLowerCase()
        const bn = `${b.employee?.first_name || ''} ${b.employee?.last_name || ''}`.trim().toLowerCase()
        return an.localeCompare(bn)
    })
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
        const orgId = organizationId.value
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
            await fetchPeriod(selectedPeriod.value === 'custom' ? (customApplied.value || '30d') : selectedPeriod.value)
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

const parseDateLocal = (isoDate) => {
    if (!isoDate) return null
    const key = toDateKey(isoDate)
    if (key) return new Date(`${key}T00:00:00`)
    const d = new Date(isoDate)
    return isNaN(d.getTime()) ? null : d
}

const formatDayWeek = (isoDate) => {
    if (!isoDate) return { weekday: '', day: '', monthShort: '' }
    const d = parseDateLocal(isoDate)
    if (!d) return { weekday: '', day: '', monthShort: '' }
    return {
        weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        day: d.toLocaleDateString('en-IN', { day: '2-digit' }),
        monthShort: d.toLocaleDateString('en-IN', { month: 'short' })
    }
}

const formatFullDate = (isoDate) => {
    if (!isoDate) return ''
    const d = parseDateLocal(isoDate)
    if (!d) return String(isoDate)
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
    // fetchPeriod is triggered by the immediate `selectedPeriod` watcher.
    const y = now.getFullYear()
    const m = now.getMonth() + 1
    await Promise.all([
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
