import { defineStore } from 'pinia'
import { useAuthStore } from '../shared/auth.store'

export const useDepartmentStore = defineStore('department', {
    state: () => ({
        total: 0,
        department_select: [],
        departments: [],
        page: 1,
        limit: 10,
        totalPages: 0,
        search: null,
        sortBy: 'created_at',
        sortOrder: 'desc',
        organization_id: null,
        loading: false,
        error: null,
        name: null,
        code: null,
        description: null,
        note: null,
        department_head_id: null,
        department_head_start_date: null,
        parent_id: null,
        department_id: null
    }),
    actions: {
        async fetchDepartmentEmployees(organization_id, department_id) {
            console.log('department.store.js @ Line 136:', {
                organization_id,
                department_id
            });
            const toast = useToast()
            try {
                const { $api } = useNuxtApp()
                const { data } = await $api.get(`/departments/employee-list`, {
                    params: {
                        organization_id,
                        department_id
                    },
                })
                console.log('department.store.js @ Line 36:', data);
                return data
            } catch (err) {
                console.error('[department-store] fetch department error:', err)
                toast.error({ title: 'Error!', message: err.message, timeout: 1500 })
            }
        },
        async fetchAllDepartments() {
            const toast = useToast()
            try {
                const { $api } = useNuxtApp()
                const auth = useAuthStore()
                const { data } = await $api.get(`/departments/all`, {
                    params: {
                        organization_id: this.organization_id ? this.organization_id : auth.organization,
                    },
                })

                const depts = data.departments || []
                const parentMap = {}
                depts.forEach(d => { if (d.parent_id) parentMap[d.id] = d.parent_id })

                this.department_select = depts.map(e => {
                    let label = e.name
                    if (e.parent_id) {
                        const parent = depts.find(d => d.id === e.parent_id)
                        if (parent) label = `${parent.name} >> ${e.name}`
                    }
                    if (e.code) label += ` (${e.code})`
                    return {
                        value: e.id,
                        label,
                        name: e.name,
                        parent_id: e.parent_id || null,
                        children: e.children || [],
                    }
                })
            } catch (error) {
                console.error('[department-store] fetch department error:', error)
                toast.error({ title: 'Error!', message: error.message, timeout: 1500 })
            }
        },
        async deleteDepartment() {
            const toast = useToast()
            try {
                const { $api } = useNuxtApp()
                const { data } = await $api.delete(`/departments/${this.department_id}`)
                if (data.success) {
                    toast.success({
                        title: 'Success!',
                        message: data.message,
                        timeout: 1500
                    })
                    this.fetchDepartments()
                } else {
                    toast.error({
                        title: 'Error!',
                        message: data.message,
                        timeout: 1500
                    })
                }
            } catch (err) {
                console.error('[department-store] Delete department error:', err)
                toast.error({ title: 'Error!', message: err.message, timeout: 1500 })
            }
        },
        async saveDepartment() {
            const toast = useToast()
            const extractId = (v) => v && typeof v === 'object' && 'value' in v ? v.value : (v || null)
            const toIso = (v) => {
                if (!v) return null
                const d = v instanceof Date ? v : new Date(v)
                return isNaN(d.getTime()) ? null : d.toISOString()
            }
            try {
                const { $api } = useNuxtApp()
                const payload = {
                    name: this.name,
                    code: this.code,
                    description: this.description,
                    note: this.note,
                    department_head_id: extractId(this.department_head_id),
                    department_head_start_date: toIso(this.department_head_start_date),
                    parent_id: extractId(this.parent_id),
                    organization_id: this.organization_id
                }

                let ok = false
                if (this.department_id) {
                    const { data } = await $api.put(`/departments/${this.department_id}`, payload)
                    ok = !!data.success
                    if (ok) {
                        toast.success({ title: 'Success!', message: data.message, timeout: 1500 })
                        this.name = null; this.code = null; this.description = null; this.note = null
                        this.department_head_id = null; this.department_head_start_date = null; this.parent_id = null
                    } else {
                        toast.error({ title: 'Error!', message: data.message, timeout: 1500 })
                    }
                } else {
                    const { data } = await $api.post('/departments', payload)
                    ok = !!data.success
                    if (ok) {
                        toast.success({ title: 'Success!', message: data.message, timeout: 1500 })
                        this.name = null; this.code = null; this.description = null; this.note = null
                        this.department_head_id = null; this.department_head_start_date = null; this.parent_id = null
                        this.page = 1
                    } else {
                        toast.error({ title: 'Error!', message: data.message, timeout: 1500 })
                    }
                }

                if (ok) await this.fetchDepartments()
                return ok
            } catch (error) {
                console.error('❌ Failed to save department:', error)
                toast.error({
                    title: 'Error!',
                    message: error.message,
                    timeout: 1500
                })
                return error
            }
        },
        async fetchDepartments() {
            const { $api } = useNuxtApp()

            // merge provided options with current meta defaults
            const organization_id = this.organization_id
            const page = this.page
            const limit = this.limit
            const sortBy = this.sortBy
            const sortOrder = this.sortOrder
            const search = this.search != '' || this.search != null ? this.search : null

            this.loading = true
            this.error = null

            try {
                const { data } = await $api.get('/departments', {
                    params: {
                        page,
                        organization_id,
                        limit,
                        search,
                        sort_by: sortBy,
                        sort_order: sortOrder,
                    },
                })

                this.total = data.total
                this.totalPages = data.total_pages
                this.departments = data.departments
            } catch (err) {
                console.error('❌ Failed to fetch departments:', err)
                this.error = err
            } finally {
                setTimeout(() => {
                    this.loading = false
                }, 1000);
            }
        },
    }
})