import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'

export const usePenalizationPolicyStore = defineStore('penalizationPolicy', {
  state: () => ({
    policies: [],
    loading: false,
    saving: false,
    error: null,
    assignments: [],
    assignmentTotal: 0,
    assignmentPage: 1,
    assignmentLimit: 10,
    assignmentTotalPages: 1,
  }),
  actions: {
    _org() { const auth = useAuthStore(); return auth.organization || auth.organizationId || null },
    async fetchPolicies() {
      this.loading = true; this.error = null
      try {
        const { $api } = useNuxtApp()
        const { data } = await $api.get('/penalization-policies')
        this.policies = Array.isArray(data?.policies) ? data.policies : []
        return this.policies
      } catch (e) { this.error = e; this.policies = []; throw e }
      finally { this.loading = false }
    },
    async getPolicy(id) {
      const { $api } = useNuxtApp()
      const { data } = await $api.get(`/penalization-policies/${id}`)
      return data?.policy
    },
    async savePolicy(payload, id = null) {
      this.saving = true; this.error = null
      try {
        const { $api } = useNuxtApp()
        const normalizeStatus = (s) => {
          const v = String(s || 'DRAFT').toUpperCase()
          return ['DRAFT','ACTIVE','ARCHIVED'].includes(v) ? v : 'DRAFT'
        }
        const body = {
          ...payload,
          status: normalizeStatus(payload?.status),
          effective_from: payload?.effective_from || payload?.effectiveFrom || '',
          deduction_mode: payload?.deduction_mode || payload?.deductionMode || 'LOSS_OF_PAY',
          buffer_days: Number(payload?.buffer_days ?? payload?.bufferDays ?? 0),
          reasons: Array.isArray(payload?.reasons) ? payload.reasons : [],
          rules: payload?.rules && typeof payload.rules === 'object' ? payload.rules : {},
        }
        const url = id ? `/penalization-policies/${id}` : '/penalization-policies'
        const method = id ? 'put' : 'post'
        const { data } = await $api[method](url, body)
        await this.fetchPolicies()
        return data?.policy
      } catch (e) { this.error = e; throw e }
      finally { this.saving = false }
    },
    async archivePolicy(id) {
      const { $api } = useNuxtApp()
      const { data } = await $api.delete(`/penalization-policies/${id}`)
      await this.fetchPolicies()
      return data
    },
    async fetchAssignments(params = {}) {
      this.loading = true; this.error = null
      try {
        const { $api } = useNuxtApp()
        const { data } = await $api.get('/penalization-policies/assignments', { params: {
          page: this.assignmentPage, limit: this.assignmentLimit, ...params,
        }})
        this.assignments = data?.rows || []
        this.assignmentTotal = Number(data?.total || 0)
        this.assignmentTotalPages = Number(data?.total_pages || 1)
        return data
      } catch (e) { this.error = e; this.assignments = []; throw e }
      finally { this.loading = false }
    },
    async bulkAssign(policyId, payload) {
      const { $api } = useNuxtApp()
      const { data } = await $api.post(`/penalization-policies/${policyId}/assignments/bulk`, payload)
      return data
    },
  }
})
