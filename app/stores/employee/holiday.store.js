// stores/holidayPublic.store.js
import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'

export const useHolidayStore = defineStore('holidayPublic', {
    state: () => ({
        holidays: [],
        upcomingHoliday: null,

        filter_year: new Date().getFullYear(), // default year
        loading: false,
        error: null,
    }),

    actions: {
        /** ---------------------------------------------------------
         *  Fetch ALL holidays (server returns all for org)
        --------------------------------------------------------- **/
        async fetchAllHolidays() {
            const { $api } = useNuxtApp()
            const auth = useAuthStore()

            this.loading = true
            this.error = null

            try {
                // Prefer the employee's assigned holiday policy (org-wide fallback
                // for admin scopes / employees without an assignment).
                const employeeId = auth.employee || auth.user?.id || ''
                let policyId = ''
                if (employeeId && /^[a-f0-9]{24}$/i.test(String(employeeId))) {
                    try {
                        const { data } = await $api.get(`/employees/${employeeId}/holiday-policy`, {
                            params: { organization_id: auth.organization }
                        })
                        policyId = data?.assignment?.policy_id || ''
                    } catch { /* no assignment → org-wide */ }
                }

                const params = { organization_id: auth.organization }
                if (policyId) params.policy_id = policyId
                const { data } = await $api.get('/holidays', { params })

                let list = data.holidays || []
                if (policyId) {
                    list = list.filter(h => !h.policy_id || h.policy_id === policyId)
                }
                // De-dupe defensive (API may return legacy/duplicate rows).
                const seen = new Set()
                this.holidays = list.filter(h => {
                    const key = `${String(h.date).slice(0, 10)}|${h.name}|${h.policy_id || ''}`
                    if (seen.has(key)) return false
                    seen.add(key)
                    return true
                })

                // sync upcoming holiday
                this.computeUpcomingHoliday()

                return data
            } catch (err) {
                console.error('[holidayPublicStore] fetchAllHolidays error:', err)
                this.error = err
            } finally {
                this.loading = false
            }
        },

        /** ---------------------------------------------------------
         *  Compute upcoming holiday (including today's)
        --------------------------------------------------------- **/
        computeUpcomingHoliday() {
            if (!this.holidays.length) {
                this.upcomingHoliday = null
                return
            }

            const todayKey = new Date().toISOString().slice(0, 10)

            const normalize = (val) => {
                if (!val) return null
                if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val
                const d = new Date(val)
                if (isNaN(d)) return null
                return d.toISOString().slice(0, 10)
            }

            const upcoming = this.holidays
                .map(h => ({
                    ...h,
                    _key: normalize(h.date)
                }))
                .filter(h => h._key && h._key >= todayKey)
                .sort((a, b) => (a._key > b._key ? 1 : -1))[0]

            this.upcomingHoliday = upcoming || null
        },

        /** ---------------------------------------------------------
         * Filter holidays by selected year
        --------------------------------------------------------- **/
        getHolidaysByYear() {
            return this.holidays.filter(h => {
                const d = new Date(h.date)
                return d.getFullYear() === Number(this.filter_year)
            })
        }
    }
})
