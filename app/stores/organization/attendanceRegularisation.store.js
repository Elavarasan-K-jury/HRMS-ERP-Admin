import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'

export const useAttendanceRegularisationStore = defineStore('attendanceRegularisation', {
  state: () => ({
    regularisations: [],
    currentRegularisation: null,
    loading: false,
    error: null,
    usage: { used: 0, max: 3, remaining: 3, period: '' },

    form: {
      attendance_id: '',
      date: '',
      type: 'ADJUST_LOGS',
      requested_in_time: '',
      requested_out_time: '',
      note: '',
    },

    bulkForm: {
      confirmation_flag: '',
      items: [],
    },
  }),

  getters: {
    organization_id() {
      const auth = useAuthStore()
      return auth.admin?.organization_id || auth.organization || ''
    },
  },

  actions: {
    resetForm() {
      this.form = {
        attendance_id: '',
        date: '',
        type: 'ADJUST_LOGS',
        requested_in_time: '',
        requested_out_time: '',
        note: '',
      }
    },

    resetBulkForm() {
      this.bulkForm = {
        confirmation_flag: '',
        items: [],
      }
    },

    async submitRegularisation(payload) {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const body = payload || this.form
        const { data } = await $api.post('/attendance/regularise', body)
        if (data?.regularisation) this.regularisations.unshift(data.regularisation)
        await this.fetchUsage().catch(() => {})
        this.resetForm()
        return { success: true }
      } catch (e) {
        this.error = e?.response?.data?.error || e.message
        return { success: false, error: this.error }
      } finally {
        this.loading = false
      }
    },

    async fetchUsage(params = {}) {
      const { $api } = useNuxtApp()
      try {
        const { data } = await $api.get('/attendance/regularise/usage', { params })
        if (data) this.usage = { used: data.used ?? 0, max: data.max ?? 3, remaining: data.remaining ?? 0, period: data.period ?? '' }
        return this.usage
      } catch (e) {
        return this.usage
      }
    },

    async fetchRegularisations(params = {}) {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const { data } = await $api.get('/attendance/regularise', { params })
        this.regularisations = data?.regularisations || []
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },

    async fetchRegularisation(id) {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const { data } = await $api.get(`/attendance/regularise/${id}`)
        this.currentRegularisation = data?.regularisation
        return data?.regularisation
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },

    async updateRegularisation(id, payload) {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const { data } = await $api.put(`/attendance/regularise/${id}`, payload)
        const idx = this.regularisations.findIndex(r => r.id === id)
        if (idx !== -1 && data?.regularisation) this.regularisations[idx] = data.regularisation
        return { success: true, regularisation: data?.regularisation }
      } catch (e) {
        this.error = e?.response?.data?.error || e.message
        return { success: false, error: this.error }
      } finally { this.loading = false }
    },

    async cancelRegularisation(id, reason='') {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const { data } = await $api.post(`/attendance/regularise/${id}/cancel`, { reason })
        const idx = this.regularisations.findIndex(r => r.id === id)
        if (idx !== -1 && data?.regularisation) this.regularisations[idx] = data.regularisation
        await this.fetchUsage().catch(()=>{})
        return { success: true, regularisation: data?.regularisation }
      } catch (e) {
        this.error = e?.response?.data?.error || e.message
        return { success: false, error: this.error }
      } finally { this.loading = false }
    },

    async submitBulkRegularise(items) {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const { data } = await $api.post('/attendance/regularise/bulk', {
          items,
          confirmation_flag: 'CONFIRMED',
        })
        this.resetBulkForm()
        return { success: true, processed: data?.processed, results: data?.results }
      } catch (e) {
        this.error = e.message
        return { success: false, error: e.message }
      } finally {
        this.loading = false
      }
    },
  },
})
