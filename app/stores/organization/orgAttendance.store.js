import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'

function pad2(n) { return String(n).padStart(2, '0') }
function dateKeyFrom(v) {
    if (!v) return ''
    if (v instanceof Date) {
        if (isNaN(v.getTime())) return ''
        return `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}`
    }
    const s = String(v).trim()
    const plain = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (plain) return `${plain[1]}-${plain[2]}-${plain[3]}`
    // dd/mm/yyyy (or dd-mm-yyyy) from proto display format (already IST business date).
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/)
    if (dmy) return `${dmy[3]}-${pad2(dmy[2])}-${pad2(dmy[1])}`
    const d = new Date(s)
    if (isNaN(d.getTime())) return ''
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
function eachDay(start, end) {
    const out = []
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate())
    while (cur <= last) { out.push(new Date(cur)); cur.setDate(cur.getDate() + 1) }
    return out
}
function rangeForPeriod(periodId, now) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (periodId === '30d') {
        const start = new Date(today); start.setDate(start.getDate() - 29)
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
    while (cur <= last) { out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}`); cur.setMonth(cur.getMonth() + 1) }
    return out
}

export const useAttendanceStore = defineStore('attendance', {
    state: () => ({
        days: [],               // array of daily records
        stats: null,            // monthly stats
        success: false,
        loading: false,
        error: null,
        month: null,
    }),

    getters: {
        getDays: (s) => s.days,
        getStats: (s) => s.stats,

        // Derived UI helpers
        totalWorkingDays: (s) => s.days?.length || 0,
        totalPresentDays: (s) =>
            s.days?.filter((d) =>
                d.attendance?.some(a => a.status !== 'ABSENT')
            ).length || 0,
    },

    actions: {
        async fetchMonthlyAttendance(month) {
            this.loading = true
            const auth = useAuthStore()
            this.error = null
            this.month = month

            const { $api } = useNuxtApp()

            try {
                const { data } = await $api.get('/attendance/organization-monthly', {
                    params: {
                        organization_id: auth.organization,
                        month
                    }
                })

                this.days = (data.days || []).slice().sort((a, b) => String(b?.date || '').localeCompare(String(a?.date || '')))
                this.stats = data.stats || null
                this.success = data.success ?? true
                return data
            } catch (err) {
                console.error('❌ Monthly attendance error:', err)
                this.error = err?.response?.data?.error || err.message
                throw err
            } finally {
                this.loading = false
            }
        },

        async fetchAttendanceForPeriod({ periodId = '30d', now = new Date() } = {}) {
            this.loading = true
            const auth = useAuthStore()
            this.error = null
            const { $api } = useNuxtApp()
            try {
                const { start, end } = rangeForPeriod(periodId, now)
                const months = monthsBetween(start, end)
                const results = await Promise.all(months.map((month) =>
                    $api.get('/attendance/organization-monthly', {
                        params: { organization_id: auth.organization, month }
                    }).then(r => r.data).catch(() => ({ days: [], stats: null }))
                ))
                const startKey = dateKeyFrom(start)
                const endKey = dateKeyFrom(end)
                const byDate = new Map()
                for (const res of results) {
                    for (const day of (res?.days || [])) {
                        const key = dateKeyFrom(day.date)
                        if (!key || key < startKey || key > endKey) continue
                        if (!byDate.has(key)) byDate.set(key, { date: key, attendance: [] })
                        const bucket = byDate.get(key)
                        const existing = new Set((bucket.attendance || []).map(a => a.id || `${a.employee_id}:${key}`))
                        for (const a of (day.attendance || [])) {
                            const k = a.id || `${a.employee_id}:${key}`
                            if (!existing.has(k)) { bucket.attendance.push(a); existing.add(k) }
                        }
                    }
                }
                // ensure all days in range exist (so empty days render consistently)
                for (const d of eachDay(start, end)) {
                    const key = dateKeyFrom(d)
                    if (!byDate.has(key)) byDate.set(key, { date: key, attendance: [] })
                }
                this.days = Array.from(byDate.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                this.stats = results[results.length - 1]?.stats || results[0]?.stats || null
                this.success = true
                this.month = periodId
                return { days: this.days, stats: this.stats }
            } catch (err) {
                console.error('❌ Period attendance error:', err)
                this.error = err?.response?.data?.error || err.message
                throw err
            } finally {
                this.loading = false
            }
        },

        reset() {
            this.days = []
            this.stats = null
            this.success = false
        }
    }
})
