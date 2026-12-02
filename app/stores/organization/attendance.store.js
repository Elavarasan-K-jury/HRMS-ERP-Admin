// app/stores/organization/attendance.store.js
import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'
import { useUtilsStore } from '../shared/utils.store'
import { assignmentForDate, isFlexibleShift } from '../../data/attendanceCalendar'
import { loadAttendanceCalendarData } from '../../data/attendanceCalendarData'

const pad2 = (n) => String(n).padStart(2, '0')

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Backend returns dates as YYYY-MM-DD (logs) or dd/mm/yyyy (attendance objects). */
function dateKeyFrom(value) {
    if (!value) return ''
    const s = String(value)
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (m) return `${m[1]}-${m[2]}-${m[3]}`
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (m) return `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`
    const d = new Date(s)
    return isNaN(d) ? '' : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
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
        async fetchAttendanceLogs({ periodId = '30d', now = new Date() } = {}) {
            const employeeId = this.employeeId()
            if (!employeeId) {
                this.logRows = []
                return
            }

            this.logsLoading = true
            this.logsError = null
            this.logsParams = { periodId, now }

            try {
                const { $api } = useNuxtApp()
                const authStore = useAuthStore()
                const { start, end } = rangeForPeriod(periodId, now)
                const months = monthsBetween(start, end)

                /* Shift start seconds are needed to restore the seconds the
                   backend drops from late_arrival_minutes. Module-cached, so
                   this reuses the Timings card loader — no extra API calls. */
                let shiftAssignments = []
                try {
                    const calendar = await loadAttendanceCalendarData({
                        employeeId,
                        organizationId: authStore.organization || authStore.user?.organization_id || '',
                    })
                    shiftAssignments = calendar?.shiftAssignments ?? []
                } catch { /* lateness still works with 0 shift-start seconds */ }

                const [attendanceResults, logsResult] = await Promise.all([
                    Promise.all(months.map((month) =>
                        $api.get('/attendance', { params: { employee_id: employeeId, month } })
                            .then((r) => r.data?.attendance ?? [])
                            .catch(() => [])
                    )),
                    $api.get('/attendance/logs', { params: { employee_id: employeeId } })
                        .then((r) => r.data?.logs ?? [])
                        .catch(() => []),
                ])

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
                    const isFuture = key > todayKey
                    const isHoliday = ['HOLIDAY', 'WEEKLY_OFF', 'WEEK_OFF'].includes(status)
                    const isLeave = status === 'LEAVE'
                    const hasPunch = punches.some((p) => normalizeLogType(p.type) === 'CLOCK_IN')

                    const grossHours = Number(rec?.gross_hours ?? 0)
                    const effectiveHours = Number(rec?.effective_hours ?? 0)
                    const breakHours = punches.length
                        ? breakFromPunches(punches)
                        : Math.max(0, grossHours - effectiveHours)
                    const safeGrossHours = Math.max(grossHours, effectiveHours)
                    const lateMinutes = Number(rec?.late_arrival_minutes ?? 0)

                    let arrival = { kind: 'none', label: '—' }
                    if (isHoliday) {
                        arrival = { kind: 'week_off', label: status === 'HOLIDAY' ? 'HOLIDAY' : 'W-OFF' }
                    } else if (isLeave) {
                        arrival = { kind: 'leave', label: 'LEAVE' }
                    } else if (isFuture) {
                        arrival = { kind: 'none', label: '—' }
                    } else if (lateMinutes > 0) {
                        const firstIn = punches.find((p) => normalizeLogType(p.type) === 'CLOCK_IN')
                        const actualInMs = firstIn ? new Date(firstIn.created_at).getTime() : parseStamp(rec?.check_in)
                        const assignment = assignmentForDate(d, shiftAssignments)
                        const shift = assignment?.shift
                        const startMs = shift && !isFlexibleShift(shift) ? shiftStartMsOnDate(shift, d) : null
                        let lateSeconds = lateMinutes * 60
                        if (actualInMs != null && startMs != null) {
                            const delta = Math.floor((actualInMs - startMs) / 1000)
                            if (delta > 0) lateSeconds = delta
                        }
                        arrival = {
                            kind: 'late',
                            label: formatLateDuration(lateSeconds),
                        }
                    } else if (hasPunch) {
                        arrival = { kind: 'ontime', label: 'On time' }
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
                        isWeekOff: isHoliday,
                        isLeave,
                        isFuture,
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
