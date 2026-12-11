<template>
    <div class="flex flex-col gap-3" data-testid="ttp-alloc-root">
        <!-- Header -->
        <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs text-white/50 max-w-2xl">
                Each employee's current explicit time tracking policy assignment. Employees without an explicit
                assignment fall back to the organization default (not shown here as an explicit policy).
            </p>
            <div class="flex items-center gap-2">
                <span class="text-xs text-white/50 bg-white/10 px-2 py-0.5 rounded">{{ total }} employee<span
                        v-if="total !== 1">s</span></span>
                <UiButton v-if="selectedIds.size" color="#4aff7a" prepend-icon="ion:create-outline"
                    :text="`Update Time Tracking Policy (${selectedIds.size})`" size="sm"
                    data-testid="ttp-alloc-bulk-open" @click="openBulk" />
            </div>
        </div>

        <!-- Filter toolbar (same pattern as shift/weekly-off assignment pages) -->
        <div class="relative z-20 flex flex-wrap items-center gap-2 rounded-lg bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg px-4 py-3">
            <div class="min-w-[220px] max-w-[340px] flex-1">
                <UiSearch v-model="search" color="#4aff7a" rounded="lg" placeholder="Search employees..."
                    data-testid="ttp-alloc-search" />
            </div>
            <EmployeesFilterDropdown v-model="selectedBranches" :options="branchOptions" title="Business Unit"
                data-testid="ttp-alloc-filter-business-unit" />
            <EmployeesFilterDropdown v-model="selectedDepartments" :options="deptOptions" title="Department"
                data-testid="ttp-alloc-filter-department" />
            <EmployeesFilterDropdown v-model="selectedSubDepartments" :options="subDeptOptions" title="Sub Department"
                data-testid="ttp-alloc-filter-sub-department" />
            <EmployeesFilterDropdown v-model="selectedLocations" :options="locationOptions" title="Location"
                data-testid="ttp-alloc-filter-location" />
            <select v-model="captureScheme" data-testid="ttp-alloc-filter-capture"
                class="rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-sm text-white/90 outline-none transition focus:border-emerald-300/60 min-w-[150px]">
                <option value="">Capture Scheme: All</option>
                <option value="WEB">WEB</option>
                <option value="REMOTE">REMOTE</option>
                <option value="BIO_METRIC">BIO_METRIC</option>
            </select>
            <UiButton size="xs" color="#4aff7a" text="Reset" prepend-icon="ion:close-circle-outline"
                data-testid="ttp-alloc-reset" :disabled="!hasActiveFilters" @click="resetFilters" />
        </div>

        <!-- Error -->
        <div v-if="error && !loading"
            class="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300 flex items-center justify-between gap-3"
            data-testid="ttp-alloc-error">
            <span>{{ error }}</span>
            <button class="text-xs underline text-rose-200 hover:text-white" @click="fetchAllocation">Retry</button>
        </div>

        <!-- Empty -->
        <div v-else-if="!loading && !rows.length && !error"
            class="rounded-lg border border-white/15 bg-white/10 px-4 py-10 flex flex-col items-center justify-center gap-2 text-white/70"
            data-testid="ttp-alloc-empty">
            <Icon name="lucide:inbox" class="w-6 h-6 opacity-80" />
            <span>No employees found</span>
            <UiButton v-if="hasActiveFilters" size="xs" color="#4aff7a" text="Clear filters"
                prepend-icon="ion:close-circle-outline" @click="resetFilters" />
        </div>

        <!-- Loading skeleton -->
        <div v-else-if="loading" class="rounded-lg border border-white/15 overflow-hidden">
            <div class="h-10 bg-white/5 animate-pulse" />
            <div v-for="i in 5" :key="i" class="h-12 border-t border-white/5 bg-white/[0.03] animate-pulse" />
        </div>

        <!-- Allocation table -->
        <div v-else class="overflow-x-auto rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl shadow-lg">
            <table class="w-full text-sm">
                <thead>
                    <tr class="bg-white/5 text-left text-xs text-white/50">
                        <th class="px-3 py-2.5 w-9">
                            <input type="checkbox" data-testid="ttp-alloc-select-all" :checked="allPageSelected"
                                :indeterminate.prop="somePageSelected && !allPageSelected"
                                class="h-3.5 w-3.5 cursor-pointer accent-emerald-300" @change="toggleAllPage" />
                        </th>
                        <th class="px-3 py-2.5 font-medium">Employee Name</th>
                        <th class="px-3 py-2.5 font-medium">Employee Number</th>
                        <th class="px-3 py-2.5 font-medium">Department</th>
                        <th class="px-3 py-2.5 font-medium">Location</th>
                        <th class="px-3 py-2.5 font-medium">Business Unit</th>
                        <th class="px-3 py-2.5 font-medium">Reporting Manager</th>
                        <th class="px-3 py-2.5 font-medium">Time Tracking Policy</th>
                        <th class="px-3 py-2.5 font-medium">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in rows" :key="row.employee_id"
                        class="border-t border-white/5 hover:bg-white/5 transition-colors"
                        data-testid="ttp-alloc-row" :data-employee-id="row.employee_id">
                        <td class="px-3 py-2.5">
                            <input type="checkbox" data-testid="ttp-alloc-row-select" :checked="selectedIds.has(row.employee_id)"
                                class="h-3.5 w-3.5 cursor-pointer accent-emerald-300"
                                @change="toggleRow(row.employee_id)" />
                        </td>
                        <td class="px-3 py-2.5">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <div class="shrink-0 w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xs font-semibold">
                                    {{ initials(row.employee_name) }}
                                </div>
                                <span class="text-white/90 truncate">{{ row.employee_name || '—' }}</span>
                            </div>
                        </td>
                        <td class="px-3 py-2.5 text-white/60">{{ row.employee_number || '—' }}</td>
                        <td class="px-3 py-2.5 text-white/60">{{ row.department || '—' }}</td>
                        <td class="px-3 py-2.5 text-white/60">{{ row.location || '—' }}</td>
                        <td class="px-3 py-2.5 text-white/60">{{ row.business_unit || '—' }}</td>
                        <td class="px-3 py-2.5 text-white/60">{{ row.reporting_to || '—' }}</td>
                        <td class="px-3 py-2.5">
                            <template v-if="row.policy_id">
                                <span class="text-white/90" data-testid="ttp-alloc-policy-name">{{ row.policy_name }}</span>
                                <span class="block text-xs text-white/40" data-testid="ttp-alloc-policy-window">
                                    {{ row.effective_from }} → {{ row.effective_to || 'Open ended' }}
                                </span>
                            </template>
                            <span v-else class="text-white/40 italic" data-testid="ttp-alloc-no-policy">No explicit
                                assignment</span>
                        </td>
                        <td class="px-3 py-2.5">
                            <button type="button" title="Update Time Tracking Policy" aria-label="Update Time Tracking Policy"
                                class="p-1.5 rounded text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 transition-colors"
                                data-testid="ttp-alloc-row-edit" @click="openSingle(row)">
                                <Icon name="ion:create-outline" class="w-4 h-4" />
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>

            <!-- Pagination (server-side) -->
            <div v-if="total > 0"
                class="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 border-t border-white/10 bg-white/5">
                <div class="flex items-center gap-2 text-xs text-white/70">
                    <span>Rows</span>
                    <select v-model.number="limit" data-testid="ttp-alloc-limit" @change="changeLimit"
                        class="rounded border border-white/15 bg-black/20 px-2 py-1 text-white/90 outline-none">
                        <option v-for="n in [10, 25, 50]" :key="n" :value="n">{{ n }}</option>
                    </select>
                    <span class="mx-1 opacity-50">&middot;</span>
                    <span class="text-white">{{ rangeStart }}–{{ rangeEnd }}</span>
                    of
                    <span class="text-white">{{ total }}</span>
                    <span class="mx-1 opacity-50">&middot;</span>
                    Page <span class="text-white">{{ page }}</span> of
                    <span class="text-white">{{ totalPages }}</span>
                </div>
                <div class="flex items-center gap-1.5">
                    <button class="btn-lite" data-testid="ttp-alloc-prev" :disabled="page <= 1 || loading"
                        @click="prevPage">
                        <Icon name="lucide:chevron-left" class="w-4 h-4" /> Prev
                    </button>
                    <button class="btn-lite" data-testid="ttp-alloc-next" :disabled="page >= totalPages || loading"
                        @click="nextPage">
                        Next <Icon name="lucide:chevron-right" class="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>

        <!-- Update modal: bulk (selected rows) or single employee (row action) -->
        <UiModal v-model="modalOpen" :show-footer="false" title="Update Time Tracking Policy" size="sm">
            <div class="flex flex-col gap-4" data-testid="ttp-alloc-modal">
                <p class="text-sm text-white/70" data-testid="ttp-alloc-modal-subtitle">
                    {{ modalMode === 'single' && targetRow
                        ? `1 employee selected — ${targetRow.employee_name}`
                        : `${selectedIds.size} employee${selectedIds.size === 1 ? '' : 's'} selected` }}
                </p>

                <div>
                    <label class="block text-xs text-white/55 mb-1">Time Tracking Policy</label>
                    <FormSelect v-model="modalForm.policyId" :options="activePolicyOptions"
                        placeholder="Select policy (active only)" color="#4aff7a"
                        data-testid="ttp-alloc-modal-policy" />
                </div>

                <div>
                    <label class="block text-xs text-white/55 mb-1">Effective From</label>
                    <input v-model="modalForm.effectiveFrom" type="date" data-testid="ttp-alloc-modal-from"
                        class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-400/50" />
                </div>

                <p v-if="modalError" class="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
                    data-testid="ttp-alloc-modal-error">
                    {{ modalError }}
                </p>

                <div class="flex justify-end gap-2">
                    <UiButton color="#fff" text="Cancel" size="sm" data-testid="ttp-alloc-modal-cancel"
                        @click="closeModal" />
                    <UiButton color="#4aff7a" text="Update Policy" size="sm" :loading="modalSaving"
                        :disabled="!modalForm.policyId || !modalForm.effectiveFrom || modalSaving"
                        data-testid="ttp-alloc-modal-submit" @click="submitModal" />
                </div>
            </div>
        </UiModal>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ttpErrorMessage } from '~/utils/timeTrackingPolicy'
import { useDepartmentStore } from '~/stores/organization/department.store'
import { useBranchStore } from '~/stores/organization/branch.store'
import { useLocationStore } from '~/stores/organization/location.store'
import { useAuthStore } from '~/stores/shared/auth.store'

const toast = useToast()
const route = useRoute()
const authStore = useAuthStore()
const departmentStore = useDepartmentStore()
const branchStore = useBranchStore()
const locationStore = useLocationStore()

const orgId = computed(() => authStore.organization || route.params.organization || '')

/* --------------------------- allocation list ----------------------------- */
// Server-paginated org-wide list from GET /time-tracking-policies/assignments
// (search + department/location/branch/capture filters run on the backend).
const rows = ref([])
const total = ref(0)
const totalPages = ref(1)
const page = ref(1)
const limit = ref(10)
const search = ref('')
const loading = ref(false)
const error = ref('')

const rangeStart = computed(() => (total.value === 0 ? 0 : (page.value - 1) * limit.value + 1))
const rangeEnd = computed(() => Math.min(total.value, page.value * limit.value))

const selectedBranches = ref([])
const selectedDepartments = ref([])
const selectedSubDepartments = ref([])
const selectedLocations = ref([])
const captureScheme = ref('')

const departments = computed(() => departmentStore.department_select.filter(d => !d.parent_id))
const subDepartments = computed(() => {
    const selected = selectedDepartments.value
    if (!selected.length) return []
    return departmentStore.department_select.filter(d => selected.includes(d.parent_id))
})
const deptOptions = computed(() => departments.value.map(d => ({ value: d.value, label: d.label })))
const subDeptOptions = computed(() => subDepartments.value.map(d => ({ value: d.value, label: d.label })))

const buildDepartmentFilter = () => {
    const selectedParents = selectedDepartments.value
    const selectedSubs = selectedSubDepartments.value
    if (!selectedParents.length && !selectedSubs.length) return null
    const subIds = new Set(selectedSubs)
    const parentOfSub = new Set(
        departmentStore.department_select
            .filter(d => subIds.has(d.value) && d.parent_id)
            .map(d => d.parent_id)
    )
    const ids = []
    for (const parentId of selectedParents) {
        if (parentOfSub.has(parentId)) {
            for (const subId of selectedSubs) {
                const sub = departmentStore.department_select.find(d => d.value === subId)
                if (sub?.parent_id === parentId) ids.push(subId)
            }
        } else {
            ids.push(parentId)
        }
    }
    for (const subId of selectedSubs) {
        const sub = departmentStore.department_select.find(d => d.value === subId)
        if (!sub?.parent_id || !selectedParents.includes(sub.parent_id)) {
            if (!ids.includes(subId)) ids.push(subId)
        }
    }
    return ids.length ? ids.join(',') : null
}

const hasActiveFilters = computed(() =>
    !!search.value || selectedBranches.value.length > 0 || selectedDepartments.value.length > 0
    || selectedSubDepartments.value.length > 0 || selectedLocations.value.length > 0 || !!captureScheme.value)

const fetchAllocation = async () => {
    if (!orgId.value) return
    loading.value = true
    error.value = ''
    try {
        const { $api } = useNuxtApp()
        const deptId = buildDepartmentFilter()
        const { data } = await $api.get('/time-tracking-policies/assignments', {
            params: {
                page: page.value,
                limit: limit.value,
                search: search.value || undefined,
                department_id: deptId || undefined,
                location_id: selectedLocations.value.length ? selectedLocations.value.join(',') : undefined,
                branch_id: selectedBranches.value.length ? selectedBranches.value.join(',') : undefined,
                sources: captureScheme.value || undefined,
            },
        })
        rows.value = data?.rows || []
        total.value = Number(data?.total || 0)
        totalPages.value = Math.max(1, Number(data?.total_pages || 1))
    } catch (err) {
        console.error('[ttp-allocation] fetch:', err)
        rows.value = []
        total.value = 0
        totalPages.value = 1
        error.value = ttpErrorMessage(err, 'Failed to load the allocation list')
    } finally {
        loading.value = false
    }
}

watch(search, () => {
    clearTimeout(search._t)
    search._t = setTimeout(() => { page.value = 1; fetchAllocation() }, 400)
})
watch(selectedDepartments, () => {
    const allowed = new Set(
        departmentStore.department_select
            .filter(d => selectedDepartments.value.includes(d.parent_id))
            .map(d => d.value)
    )
    const pruned = selectedSubDepartments.value.filter(v => allowed.has(v))
    if (pruned.length !== selectedSubDepartments.value.length) {
        selectedSubDepartments.value = pruned
        return
    }
    page.value = 1
    fetchAllocation()
})
watch([selectedBranches, selectedSubDepartments, selectedLocations, captureScheme], () => {
    page.value = 1
    fetchAllocation()
})
const changeLimit = () => { page.value = 1; fetchAllocation() }
const prevPage = () => { if (page.value > 1) { page.value -= 1; fetchAllocation() } }
const nextPage = () => { if (page.value < totalPages.value) { page.value += 1; fetchAllocation() } }

function resetFilters() {
    search.value = ''
    selectedBranches.value = []
    selectedDepartments.value = []
    selectedSubDepartments.value = []
    selectedLocations.value = []
    captureScheme.value = ''
    page.value = 1
    fetchAllocation()
}

/* ------------------------------ selection -------------------------------- */
// Bulk selection spans pages; cleared after a successful bulk update.
const selectedIds = ref(new Set())

const toggleRow = (id) => {
    const next = new Set(selectedIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    selectedIds.value = next
}

const allPageSelected = computed(() =>
    rows.value.length > 0 && rows.value.every(r => selectedIds.value.has(r.employee_id)))
const somePageSelected = computed(() =>
    rows.value.some(r => selectedIds.value.has(r.employee_id)))

const toggleAllPage = (e) => {
    const next = new Set(selectedIds.value)
    for (const r of rows.value) {
        if (e.target.checked) next.add(r.employee_id)
        else next.delete(r.employee_id)
    }
    selectedIds.value = next
}

/* ------------------------------ policies --------------------------------- */
// Policy selector shows ACTIVE policies only (DRAFT/ARCHIVED not assignable).
const activePolicies = ref([])
const defaultPolicyId = ref('')

const loadPolicies = async () => {
    const { $api } = useNuxtApp()
    try {
        const { data } = await $api.get('/time-tracking-policies')
        const all = data?.policies || []
        activePolicies.value = all.filter(p => p.status === 'ACTIVE')
        defaultPolicyId.value = all.find(p => p.is_default && p.status === 'ACTIVE')?.id || ''
    } catch (err) {
        console.error('[ttp-allocation] policies:', err)
        activePolicies.value = []
    }
}

const activePolicyOptions = computed(() =>
    activePolicies.value.map(p => ({
        value: p.id,
        label: p.is_default ? `${p.name} (Default)` : p.name,
    })))

/* ------------------------------ modal ------------------------------------ */
const modalOpen = ref(false)
const modalMode = ref('bulk') // 'bulk' | 'single'
const targetRow = ref(null)
const modalSaving = ref(false)
const modalError = ref('')
const modalForm = ref({ policyId: '', effectiveFrom: '' })

const today = () => {
    const d = new Date()
    const pad = n => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const openBulk = () => {
    if (!selectedIds.value.size) return
    modalMode.value = 'bulk'
    targetRow.value = null
    modalError.value = ''
    modalForm.value = { policyId: '', effectiveFrom: today() }
    modalOpen.value = true
}

const openSingle = (row) => {
    modalMode.value = 'single'
    targetRow.value = row
    modalError.value = ''
    // Prefill the current policy only when it is still assignable (ACTIVE).
    const assignable = row.policy_id && activePolicies.value.some(p => p.id === row.policy_id)
    modalForm.value = {
        policyId: assignable ? row.policy_id : '',
        effectiveFrom: today(),
    }
    modalOpen.value = true
}

const closeModal = () => {
    modalOpen.value = false
    modalError.value = ''
}

const submitModal = async () => {
    if (!modalForm.value.policyId || !modalForm.value.effectiveFrom) return
    modalSaving.value = true
    modalError.value = ''
    try {
        const { $api } = useNuxtApp()
        const policyId = modalForm.value.policyId
        const policyName = activePolicies.value.find(p => p.id === policyId)?.name || 'policy'
        const count = modalMode.value === 'single' ? 1 : selectedIds.value.size

        if (modalMode.value === 'single') {
            // Individual edit reuses the existing single-assignment API.
            await $api.post(`/time-tracking-policies/${policyId}/assignments`, {
                employee_id: targetRow.value.employee_id,
                effective_from: modalForm.value.effectiveFrom,
            })
        } else {
            // Atomic bulk: the whole batch succeeds or the whole batch fails.
            await $api.post(`/time-tracking-policies/${policyId}/assignments/bulk`, {
                employee_ids: [...selectedIds.value],
                effective_from: modalForm.value.effectiveFrom,
            })
        }

        toast.success({
            title: 'Policy updated',
            message: `${count} employee${count === 1 ? '' : 's'} now assigned to "${policyName}".`,
            timeout: 3000,
        })
        // Success: close, clear bulk selection, refresh the list.
        modalOpen.value = false
        if (modalMode.value === 'bulk') selectedIds.value = new Set()
        await fetchAllocation()
    } catch (err) {
        // Failure: keep the modal open with selections/values intact.
        modalError.value = ttpErrorMessage(err, 'Could not update the time tracking policy')
    } finally {
        modalSaving.value = false
    }
}

/* ------------------------------ filters/stores --------------------------- */
const branchOptions = computed(() =>
    branchStore.branch_select.map(b => ({ value: b.value, label: b.label })))

const locationOptions = computed(() => {
    const branchesById = {}
    branchStore.branch_select.forEach(b => { branchesById[b.value] = b.label })
    return (locationStore.locations || []).map(loc => {
        let label = loc.formatted_address || loc.name || 'Location'
        if (loc.entity_type === 'branch' && branchesById[loc.entity_id]) {
            label = `${branchesById[loc.entity_id]} — ${label}`
        } else if (loc.entity_type === 'organization') {
            label = `Organization${loc.is_headquarters ? ' (HQ)' : ''} — ${label}`
        }
        return { value: loc.id, label }
    })
})

const initials = (name) => {
    if (!name) return '—'
    return name.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('')
}

/* ------------------------------ mount ------------------------------------ */
onMounted(async () => {
    // Stores build their URLs from organization_id — must be set BEFORE
    // fetching (same pattern as shift/AssignmentsTab.vue).
    departmentStore.organization_id = orgId.value
    branchStore.organization_id = orgId.value
    locationStore.organization_id = orgId.value
    await Promise.all([
        departmentStore.fetchAllDepartments(),
        branchStore.fetchAllBranches(),
        locationStore.fetchLocations(),
        loadPolicies(),
        fetchAllocation(),
    ])
})
</script>
