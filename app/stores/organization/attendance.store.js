// app/stores/organization/attendance.store.js
import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'
import { useUtilsStore } from '../shared/utils.store'
import { assignmentForDate, isApplicableWeekday, isFlexibleShift, matchWeekOff } from '../../data/attendanceCalendar'
import { loadAttendanceCalendarData } from '../../data/attendanceCalendarData'

const pad2 = (n) => String(n).padStart(2, '0')

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Backend returns dates as YYYY-MM-DD (logs) or dd/mm/yyyy (attendance objects). */
function dateKeyFrom(value) {
    if (!value) return ''
    const s = String(value).trim()
    const plain = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (plain) return `${plain[1]}-${plain[2]}-${plain[3]}`
    // dd/mm/yyyy from proto display format (already IST business date)
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (m) return `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`
    const d = new Date(s)
    if (isNaN(d.getTime())) return ''
    // Use local date parts so IST business day is preserved (avoids UTC shift).
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** check_in/check_out arrive as 'dd/mm/yyyy, hh:mm AM/PM' (en-IN) or ISO. */
function parseStamp(value) {
    if (!value) return null
    const s = String(value)
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[,\s]+(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
    if (m) {
        let h = Number(m[4]) % 12
        if (/PM/i.test(m[6] || '')) h += 12
        return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), h, Number(m[5])).getTime()
    }
    const d = new Date(s)
    return isNaN(d) ? null : d.getTime()
}

function formatHM(hours) {
    const totalMin = Math.max(0, Math.round((Number(hours) || 0) * 60))
    return `${Math.floor(totalMin / 60)}h ${pad2(totalMin % 60)}m`
}

/** Seconds component of a shift start (HH:mm:ss or epoch ISO). Always 0 for HH:mm. */
function shiftStartSeconds(value) {
    if (!value) return 0
    const hm = String(value).match(/^\d{1,2}:\d{2}:(\d{2})/)
    if (hm) return Number(hm[1])
    const iso = String(value).match(/T\d{2}:\d{2}:(\d{2})/)
    return iso ? Number(iso[1]) : 0
}

/** Lateness display: H:MM:SS late (e.g. 0:28:42 late). */
function formatLateDuration(totalSeconds) {
    const s = Math.max(0, Math.floor(Number(totalSeconds) || 0))
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${h}:${pad2(m)}:${pad2(sec)} late`
}

function shiftStartMsOnDate(shift, dateObj) {
    if (!shift?.start_time || !dateObj) return null
    const raw = String(shift.start_time)
    const hm = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
    if (hm) {
        const d = new Date(dateObj); d.setHours(Number(hm[1]), Number(hm[2]), Number(hm[3] || 0), 0); return d.getTime()
    }
    const t = new Date(raw).getTime()
    if (Number.isNaN(t)) return null
    // If shift start is an epoch, align its time-of-day to the attendance date in local time
    const src = new Date(t)
    const d = new Date(dateObj); d.setHours(src.getHours(), src.getMinutes(), src.getSeconds(), 0); return d.getTime()
}

function shiftEndMsOnDate(shift, dateObj) {
    if (!shift?.end_time || !dateObj) return null
    const raw = String(shift.end_time)
    const hm = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
    let endMs = null
    if (hm) {
        const d = new Date(dateObj); d.setHours(Number(hm[1]), Number(hm[2]), Number(hm[3] || 0), 0); endMs = d.getTime()
    } else {
        const t = new Date(raw).getTime()
        if (Number.isNaN(t)) return null
        const src = new Date(t)
        const d = new Date(dateObj); d.setHours(src.getHours(), src.getMinutes(), src.getSeconds(), 0); endMs = d.getTime()
    }
    // Overnight shift (end earlier than start) rolls over to the next day.
    const startMs = shiftStartMsOnDate(shift, dateObj)
    if (startMs != null && endMs <= startMs) endMs += 86400000
    return endMs
}

function formatClock(value) {
    if (!value) return '—'
    const d = new Date(value)
    if (isNaN(d)) return '—'
    let h = d.getHours()
    const ampm = h >= 12 ? 'PM' : 'AM'
    h = h % 12 || 12
    return `${pad2(h)}:${pad2(d.getMinutes())} ${ampm}`
}

function normalizeLogType(type) {
    return /IN$/i.test(String(type || '')) ? 'CLOCK_IN' : 'CLOCK_OUT'
}

/** Sum of gaps between a CLOCK_OUT and the following CLOCK_IN (real punches only). */
function breakFromPunches(punches) {
    let lastOut = null
    let totalMs = 0
    for (const p of punches) {
        if (p.source === 'SYSTEM_AUTO_CLOSE') continue
        const at = new Date(p.created_at).getTime()
        if (Number.isNaN(at)) continue
        if (normalizeLogType(p.type) === 'CLOCK_IN' && lastOut !== null) {
            totalMs += at - lastOut
            lastOut = null
        } else if (normalizeLogType(p.type) === 'CLOCK_OUT') {
            lastOut = at
        }
    }
    return totalMs / 3600000
}

function eachDay(start, end) {
    const out = []
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate())
    while (cur <= last) {
        out.push(new Date(cur))
        cur.setDate(cur.getDate() + 1)
    }
    return out
}

function rangeForPeriod(periodId, now) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (periodId === '30d') {
        const start = new Date(today)
        start.setDate(start.getDate() - 29)
        return { start, end: today }
    }
    if (String(periodId || '').startsWith('custom:')) {
        const [, s, e] = String(periodId).split(':')
        const start = s ? new Date(`${s}T00:00:00`) : today
        const endRaw = e ? new Date(`${e}T00:00:00`) : today
        const end = endRaw > today ? today : endRaw
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return { start: today, end: today }
        return { start: start > end ? end : start, end }
    }
    const [y, m] = String(periodId || '').split('-').map(Number)
    if (!y || !m) return { start: today, end: today }
    const start = new Date(y, m - 1, 1)
    const monthEnd = new Date(y, m, 0)
    return { start, end: monthEnd > today ? today : monthEnd }
}

function monthsBetween(start, end) {
    const out = []
    const cur = new Date(start.getFullYear(), start.getMonth(), 1)
    const last = new Date(end.getFullYear(), end.getMonth(), 1)
    while (cur <= last) {
        out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}`)
        cur.setMonth(cur.getMonth() + 1)
    }
    return out
}

function formatRowDate(d) {
    return `${DAY_LABELS[d.getDay()]}, ${pad2(d.getDate())} ${MONTH_LABELS[d.getMonth()]}`
}

export const useEmployeeAttendanceStore = defineStore('employeeAttendance', {
    state: () => ({
        todayAttendance: null,
        grossTime: null,
        effectiveTime: null,
        attendanceList: [],
        // NO LOCALSTORAGE — always correct from backend
        isClockedOut: true,
        month: {
            value: new Date().getMonth() + 1,
            label: new Date().toLocaleString('en-IN', { month: 'long' }),
        },
        year: {
            value: new Date().getFullYear(),
            label: new Date().getFullYear(),
        },
        loading: false,
        buttonLoading: false,

        /* Attendance Logs table (dynamic, built from backend records + punches) */
        logRows: [],
        logsLoading: false,
        logsError: null,
        logsParams: null,
        todayCheckInAt: null,
        todayCheckOutAt: null,
    }),

    actions: {
        employeeId() {
            const authStore = useAuthStore()
            return authStore.employee || authStore.user?.id || ''
        },

        /* Helper: detect clock-in/out based on API response */
        evaluateClockState(att) {
            if (!att || !att.check_in) {
                this.isClockedOut = true
                return
            }
            if (dateKeyFrom(att.check_in) !== dateKeyFrom(new Date())) {
                this.isClockedOut = true
                return
            }
            this.isClockedOut = !(!att.check_out)
        },

        async getAttendancesList() {
            this.loading = true
            const { $api } = useNuxtApp()
            try {
                const { data } = await $api.get(`/attendance`, {
                    params: {
                        employee_id: this.employeeId(),
                        month: `${this.year.value}-${pad2(this.month.value)}`,
                    },
                })
                this.attendanceList = data?.attendance ?? []
            } catch (error) {
                console.error('Error fetching attendance list:', error)
            } finally {
                setTimeout(() => {
                    this.loading = false
                }, 1000)
            }
        },

        /* Today's attendance — recompute keeps effective hours in sync with punches */
        async getTodayAttendance() {
            this.loading = true
            const { $api } = useNuxtApp()

            try {
                const pad = pad2
                const today = new Date()
                const formattedDate =
                    `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`

                const { data } = await $api.post(`/attendance/recompute`, {
                    employee_id: this.employeeId(),
                    date: formattedDate,
                })

                const att = data.attendance ?? data
                const { status, ...cleaned } = att

                this.todayAttendance = cleaned
                this.grossTime = cleaned.gross_hours ?? 0
                this.effectiveTime = cleaned.effective_hours ?? 0
                this.todayCheckInAt = parseStamp(cleaned.check_in)
                this.todayCheckOutAt = parseStamp(cleaned.check_out)

                this.evaluateClockState(cleaned)
            } catch (error) {
                console.error("Error fetching today's attendance:", error)
            } finally {
                setTimeout(() => {
                    this.loading = false
                }, 1000)
            }
        },

        /**
         * Build the Logs table from real data:
         *  - GET /attendance  → one record per day (gross/effective/late/status)
         *  - GET /attendance/logs → raw CHECK_IN / CHECK_OUT punches for history
         */
        async fetchAttendanceLogs({ periodId = '30d', now = new Date(), employeeId: employeeIdArg = null } = {}) {
            const employeeId = employeeIdArg || this.employeeId()
            if (!employeeId) {
                this.logRows = []
                return
            }

            this.logsLoading = true
            this.logsError = null
            this.logsParams = { periodId, now, employeeId: employeeIdArg || null }

            try {
                const { $api } = useNuxtApp()
                const authStore = useAuthStore()
                const { start, end } = rangeForPeriod(periodId, now)
                const months = monthsBetween(start, end)

                /* Shift start seconds are needed to restore the seconds the
                   backend drops from late_arrival_minutes. Module-cached, so
                   this reuses the Timings card loader — no extra API calls. */
                let shiftAssignments = []
                let calendarHolidays = []
                let weekOffConfigs = []
                try {
                    const calendar = await loadAttendanceCalendarData({
                        employeeId,
                        organizationId: authStore.organization || authStore.user?.organization_id || '',
                    })
                    shiftAssignments = calendar?.shiftAssignments ?? []
                    calendarHolidays = calendar?.holidays ?? []
                    weekOffConfigs = calendar?.weekOffs ?? []
                } catch { /* lateness still works with 0 shift-start seconds */ }

                // dateKey → { name, restricted } for the employee's holiday policy.
                // Restricted = optional holiday (leave_optional) or an explicit
                // RESTRICTED/OPTIONAL type.
                const holidaysByDate = new Map()
                for (const h of calendarHolidays) {
                    const hkey = dateKeyFrom(h?.dateKey || h?.date)
                    if (!hkey) continue
                    const restricted = h?.leaveOptional === true || h?.leave_optional === true ||
                        String(h?.type || '').toUpperCase() === 'RESTRICTED' ||
                        String(h?.type || '').toUpperCase() === 'OPTIONAL'
                    const prev = holidaysByDate.get(hkey)
                    if (!prev || (prev.restricted && !restricted)) {
                        holidaysByDate.set(hkey, { name: h?.name || 'Holiday', restricted })
                    }
                }

                const [attendanceResults, logsResult, partialRequests, onDutyRequests] = await Promise.all([
                    Promise.all(months.map((month) =>
                        $api.get('/attendance', { params: { employee_id: employeeId, month } })
                            .then((r) => r.data?.attendance ?? [])
                            .catch(() => [])
                    )),
                    $api.get('/attendance/logs', { params: { employee_id: employeeId } })
                        .then((r) => r.data?.logs ?? [])
                        .catch(() => []),
                    // Partial-day requests (late arrival / leave early) are
                    // separate WorkdayRequests; they never rewrite attendance,
                    // so the log must overlay their pending/approved state.
                    $api.get('/attendance/on-duty', { params: { employee_id: employeeId, type: 'PARTIAL_DAY' } })
                        .then((r) => r.data?.on_duty_requests ?? [])
                        .catch(() => []),
                    // On-Duty requests (WORKDAY type ON_DUTY). Approving one
                    // writes the attendance mode back, but the log overlays the
                    // request state so an admin-approved day always renders as
                    // On Duty (and pending ones are visible immediately).
                    $api.get('/attendance/on-duty', { params: { employee_id: employeeId, type: 'ON_DUTY' } })
                        .then((r) => r.data?.on_duty_requests ?? [])
                        .catch(() => []),
                ])

                // dateKey → latest partial-day request state (approved wins,
                // then pending, so an approved day renders as Reg).
                const partialByDate = new Map()
                const partialRank = { APPROVED: 3, PENDING: 2, REJECTED: 1, CANCELLED: 1 }
                for (const req of partialRequests) {
                    const pkey = dateKeyFrom(req.start_date || req.date)
                    if (!pkey) continue
                    const pstatus = String(req.status || '').toUpperCase()
                    const prev = partialByDate.get(pkey)
                    if (!prev || (partialRank[pstatus] || 0) > (partialRank[prev.status] || 0)) {
                        partialByDate.set(pkey, { status: pstatus, partialDayType: req.partial_day_type, minutes: req.partial_minutes })
                    }
                }

                // dateKey → latest on-duty request state, spread across the
                // request's date range so multi-day OD shows on every day.
                const onDutyByDate = new Map()
                const onDutyRank = { APPROVED: 3, PENDING: 2, REJECTED: 1, CANCELLED: 1 }
                for (const req of onDutyRequests) {
                    const startKey = dateKeyFrom(req.start_date || req.date)
                    if (!startKey) continue
                    const endKey = dateKeyFrom(req.end_date) || startKey
                    const status = String(req.status || '').toUpperCase()
                    const cursor = new Date(`${startKey}T00:00:00`)
                    const last = new Date(`${endKey}T00:00:00`)
                    let guard = 0
                    while (cursor <= last && guard < 62) {
                        guard += 1
                        const okey = dateKeyFrom(cursor)
                        const prev = onDutyByDate.get(okey)
                        if (!prev || (onDutyRank[status] || 0) > (onDutyRank[prev.status] || 0)) {
                            onDutyByDate.set(okey, { status })
                        }
                        cursor.setDate(cursor.getDate() + 1)
                    }
                }

                const records = attendanceResults.flat()
                const byDate = new Map()
                for (const rec of records) {
                    const key = dateKeyFrom(rec.date)
                    if (key && !byDate.has(key)) byDate.set(key, rec)
                }

                const logsByDate = new Map()
                for (const log of logsResult) {
                    const key = dateKeyFrom(log.date) || dateKeyFrom(log.created_at)
                    if (!key) continue
                    if (!logsByDate.has(key)) logsByDate.set(key, [])
                    logsByDate.get(key).push(log)
                }
                for (const list of logsByDate.values()) {
                    list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
                }

                const todayKey = dateKeyFrom(now)
                const rows = eachDay(start, end).map((d) => {
                    const key = dateKeyFrom(d)
                    const rec = byDate.get(key)
                    const punches = logsByDate.get(key) ?? []
                    const status = String(rec?.status ?? '').toUpperCase()
                    const onDutyReq = onDutyByDate.get(key) || null
                    const onDutyStatus = String(onDutyReq?.status || '').toUpperCase()
                    // Approved on-duty request (admin-approved OD) always
                    // renders On Duty, even if the attendance write-back has
                    // not landed yet. Pending OD shows its own state.
                    const isOnDuty = String(rec?.mode ?? '').toUpperCase() === 'ON_DUTY' || onDutyStatus === 'APPROVED'
                    const isOnDutyPending = !isOnDuty && onDutyStatus === 'PENDING'
                    const isFuture = key > todayKey
                    const holiday = holidaysByDate.get(key) || null
                    const isHoliday = status === 'HOLIDAY' || Boolean(holiday)
                    const isWeekOff = status === 'WEEKLY_OFF' || status === 'WEEK_OFF'
                    const isLeave = status === 'LEAVE'
                    const hasPunch = punches.some((p) => normalizeLogType(p.type) === 'CLOCK_IN')
                    const shiftAssignment = assignmentForDate(d, shiftAssignments)
                    const shift = shiftAssignment?.shift || null

                    const grossHours = Number(rec?.gross_hours ?? 0)
                    const effectiveHours = Number(rec?.effective_hours ?? 0)
                    const breakHours = punches.length
                        ? breakFromPunches(punches)
                        : Math.max(0, grossHours - effectiveHours)
                    const safeGrossHours = Math.max(grossHours, effectiveHours)
                    const lateMinutes = Number(rec?.late_arrival_minutes ?? 0)
                    const regStatus = String(rec?.regularisation_status ?? '').toUpperCase()
                    const partial = partialByDate.get(key) || null
                    const partialStatus = String(partial?.status || '').toUpperCase()
                    // Approved (attendance regularisation OR partial-day request)
                    // → Reg badge, penalty suppressed. Pending → Reg Pending
                    // badge, but keep the penalty/shortage visible.
                    const isRegularised = status === 'REGULARISED' ||
                        regStatus === 'APPROVED' || partialStatus === 'APPROVED'
                    const isRegularisationPending = !isRegularised &&
                        (regStatus === 'PENDING' || partialStatus === 'PENDING')
                    // Cancelled/rejected request (regularisation, partial-day
                    // or on-duty) → the day is no longer covered, so the
                    // original penalty stands even when the day has punches.
                    const isRequestCancelled = regStatus === 'CANCELLED' || partialStatus === 'CANCELLED' ||
                        onDutyStatus === 'CANCELLED' || onDutyStatus === 'REJECTED'
                    // A late/half/absent day (or a PRESENT day with recorded
                    // late-arrival minutes) and no active request is a
                    // shortage → keep the penalty badge.
                    const isShortage = status === 'LATE' || status === 'HALF_DAY' || status === 'ABSENT' || lateMinutes > 0
                    const hasCheckIn = Boolean(rec?.check_in) || punches.some((p) => normalizeLogType(p.type) === 'CLOCK_IN')
                    const hasCheckOut = Boolean(rec?.check_out) || punches.some((p) => normalizeLogType(p.type) === 'CLOCK_OUT')
                    const isToday = key === todayKey
                    // Today is only flagged once the fixed shift has ended and
                    // nothing was punched at all — an employee who simply has
                    // not reached the office yet must never see a badge.
                    const weekOffForDay = weekOffConfigs.length ? matchWeekOff(d, weekOffConfigs) : null
                    const isWeekOffCalendar = Boolean(weekOffForDay && weekOffForDay.fullDay)
                    const shiftEndMs = shift && !isFlexibleShift(shift) ? shiftEndMsOnDate(shift, d) : null
                    const shiftApplicable = shift ? isApplicableWeekday(shift, d) : true
                    const isShiftEnded = shiftEndMs != null && shiftApplicable && now.getTime() >= shiftEndMs
                    // Required hours come from the assigned shift: gross = full
                    // shift span, effective = span minus the configured break.
                    const shiftStartMs = shift ? shiftStartMsOnDate(shift, d) : null
                    const shiftGrossHours = Number(shift?.gross_hours) > 0
                        ? Number(shift.gross_hours)
                        : (shiftStartMs != null && shiftEndMs != null ? (shiftEndMs - shiftStartMs) / 3600000 : null)
                    const shiftBreakHours = Number(shift?.break_minutes ?? 0) / 60
                    const requiredEffectiveHours = shiftGrossHours != null ? Math.max(0, shiftGrossHours - shiftBreakHours) : null
                    const hoursComplete = Boolean(rec) && shiftGrossHours != null &&
                        safeGrossHours + 1 / 60 >= shiftGrossHours &&
                        effectiveHours + 1 / 60 >= (requiredEffectiveHours ?? 0)
                    // A working day whose fixed shift has already ended but has
                    // no punches and no attendance record at all (e.g. a day
                    // the backend has not generated an ABSENT row for) must be
                    // treated as a missed day — for today (after shift end) and
                    // for past days alike.
                    const isUnpunchedWorkday = !isFuture && isShiftEnded &&
                        !isHoliday && !isWeekOff && !isWeekOffCalendar && !isLeave &&
                        !isOnDuty && !isOnDutyPending &&
                        !isRegularised && !isRegularisationPending &&
                        !hasCheckIn && !hasCheckOut

                    // Penalty badge: an unpunched working day after shift end,
                    // a shortage, an unpunched day with a record, a cancelled
                    // request, or a backend-flagged penalty. Past days always
                    // qualify; today only once the shift has ended unpunched.
                    const isPenalty = isUnpunchedWorkday || (!isFuture && !isToday &&
                        !isHoliday && !isWeekOff && !isLeave && !isOnDuty && !isOnDutyPending &&
                        !isRegularised && !isRegularisationPending &&
                        (isRequestCancelled || isShortage || Boolean(rec?.is_penalized) || (Boolean(rec) && !hasCheckIn && !hasCheckOut)))

                    let arrival = { kind: 'none', label: '—' }
                    if (isRegularised) {
                        arrival = { kind: 'regularised', label: 'Reg' }
                    } else if (isRegularisationPending) {
                        arrival = { kind: 'reg_pending', label: 'Reg Pending' }
                    } else if (status === 'HOLIDAY' || isWeekOff) {
                        arrival = { kind: 'week_off', label: status === 'HOLIDAY' ? 'HOLIDAY' : 'W-OFF' }
                    } else if (isLeave) {
                        arrival = { kind: 'leave', label: 'LEAVE' }
                    } else if (isOnDuty) {
                        arrival = { kind: 'onduty', label: 'ON DUTY' }
                    } else if (isOnDutyPending) {
                        arrival = { kind: 'onduty_pending', label: 'ON DUTY PENDING' }
                    } else if (isFuture) {
                        arrival = { kind: 'none', label: '—' }
                    } else if (lateMinutes > 0) {
                        // Use backend-computed late metric (shared source of truth).
                        arrival = {
                            kind: 'late',
                            label: formatLateDuration(Math.round(lateMinutes * 60)),
                            completed: hoursComplete,
                        }
                    } else if (hasPunch) {
                        arrival = { kind: 'ontime', label: 'On time', completed: hoursComplete }
                    } else if (status) {
                        arrival = { kind: 'none', label: status }
                    }

                    const recordIn = parseStamp(rec?.check_in)
                    const recordOut = parseStamp(rec?.check_out)
                    let history = punches.map((p, index) => {
                        const type = normalizeLogType(p.type)
                        const at = new Date(p.created_at).getTime()
                        let breakMinutes = null
                        if (type === 'CLOCK_IN' && index > 0 && normalizeLogType(punches[index - 1].type) === 'CLOCK_OUT') {
                            const previous = new Date(punches[index - 1].created_at).getTime()
                            if (!Number.isNaN(previous) && !Number.isNaN(at) && at > previous) {
                                breakMinutes = (at - previous) / 60000
                            }
                        }
                        return {
                            id: p.id,
                            type,
                            time: formatClock(p.created_at),
                            breakMinutes,
                        }
                    })
                    if (!history.length && (recordIn || recordOut)) {
                        history = [
                            ...(recordIn ? [{ id: `${key}-in`, type: 'CLOCK_IN', time: formatClock(recordIn) }] : []),
                            ...(recordOut ? [{ id: `${key}-out`, type: 'CLOCK_OUT', time: formatClock(recordOut) }] : []),
                        ]
                    }

                    return {
                        id: key,
                        dateKey: key,
                        attendanceId: rec?.id || '',
                        date: formatRowDate(d),
                        isHoliday,
                        isWeekOff,
                        isRestrictedHoliday: holiday?.restricted === true,
                        holidayName: holiday?.name || (status === 'HOLIDAY' ? 'Holiday' : ''),
                        isFullDayOff: status === 'HOLIDAY' || isWeekOff,
                        fullDayLabel: status === 'HOLIDAY' || (isWeekOff && holiday)
                            ? 'Full Day Holiday'
                            : (isWeekOff ? 'Full Day Week Off' : ''),
                        isLeave,
                        isOnDuty,
                        isOnDutyPending,
                        isFuture,
                        isRegularised,
                        isRegularisationPending,
                        isPenalty,
                        isPenalized: Boolean(rec?.is_penalized),
                        penaltyDays: Number(rec?.penalty_days ?? 0) || 0,
                        penaltyReason: rec?.penalty_reason || (isRequestCancelled ? 'Request cancelled' : (isShortage ? (lateMinutes > 0 ? 'Late arrival' : 'Attendance shortage') : '')),
                        effective: rec ? formatHM(effectiveHours) : '—',
                        breakTaken: rec ? formatHM(breakHours) : '—',
                        gross: rec ? formatHM(safeGrossHours) : '—',
                        arrival,
                        history,
                        historyTotalGross: rec ? formatHM(safeGrossHours) : '—',
                        historyTotalBreak: rec ? formatHM(breakHours) : '—',
                    }
                })

                this.logRows = rows.reverse()
            } catch (error) {
                this.logsError = error?.response?.data?.error || error?.message || 'Failed to load attendance logs'
                this.logRows = []
            } finally {
                this.logsLoading = false
            }
        },

        async refreshAttendanceLogs() {
            if (this.logsParams) await this.fetchAttendanceLogs(this.logsParams)
        },

        /* Clock In */
        async clockIn() {
            this.buttonLoading = true
            const toast = useToast()
            const { $api } = useNuxtApp()
            const utilsStore = useUtilsStore()

            try {
                const { data } = await $api.post(`/attendance/check-in`, {
                    employee_id: this.employeeId(),
                    ip_address: utilsStore.IpAddress,
                    latitude: utilsStore.lattitude,
                    longitude: utilsStore.longitude,
                    source: JSON.stringify({
                        browser: utilsStore.browser,
                        os: utilsStore.os,
                        userAgent: utilsStore.userAgent,
                        source: utilsStore.source
                    })
                })

                if (data.success !== false) {
                    toast.success({ title: 'Success!', message: data.message || 'Clocked in successfully', timeout: 1500 })
                } else {
                    toast.error({ title: 'Error!', message: data.message, timeout: 1500 })
                }
            } catch (error) {
                console.error('Error clocking in:', error)
                toast.error({
                    title: 'Error!',
                    message: error?.response?.data?.error || error.message,
                    timeout: 1500
                })
            } finally {
                await this.getTodayAttendance()
                await this.getAttendancesList()
                await this.refreshAttendanceLogs()
                setTimeout(() => {
                    this.buttonLoading = false
                }, 1000)
            }
        },

        /* Clock Out */
        async clockOut() {
            this.buttonLoading = true
            const toast = useToast()
            const { $api } = useNuxtApp()
            const utilsStore = useUtilsStore()
            try {
                const { data } = await $api.post(`/attendance/check-out`, {
                    employee_id: this.employeeId(),
                    ip_address: utilsStore.IpAddress,
                    latitude: utilsStore.lattitude,
                    longitude: utilsStore.longitude,
                    source: JSON.stringify({
                        browser: utilsStore.browser,
                        os: utilsStore.os,
                        userAgent: utilsStore.userAgent,
                        source: utilsStore.source
                    })
                })

                if (data.success !== false) {
                    toast.success({ title: 'Success!', message: data.message || 'Clocked out successfully', timeout: 1500 })
                } else {
                    toast.error({ title: 'Error!', message: data.message, timeout: 1500 })
                }
            } catch (error) {
                console.error('Error clocking out:', error)
                toast.error({
                    title: 'Error!',
                    message: error?.response?.data?.error || error.message,
                    timeout: 1500
                })
            } finally {
                await this.getTodayAttendance()
                if (this.month.value === new Date().getMonth() + 1 && this.year.value === new Date().getFullYear()) {
                    await this.getAttendancesList()
                }
                await this.refreshAttendanceLogs()
                setTimeout(() => {
                    this.buttonLoading = false
                }, 1000)
            }
        }
    }
})
